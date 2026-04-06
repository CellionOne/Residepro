/**
 * Paystack Payment Routes
 *
 * POST /investor/payments/initiate  — investor initiates a Paystack transaction
 * GET  /investor/payments/my-payments — investor views their payment history
 * POST /webhooks/paystack            — Paystack webhook (no auth, HMAC verified)
 */

import { Router } from "express";
import { db } from "@workspace/db";
import {
  investorsTable,
  offeringApplicationsTable,
  offeringsTable,
  paymentsTable,
  ownershipRecordsTable,
  residencesTable,
  noticesTable,
} from "@workspace/db/schema";
import { eq, and, desc } from "drizzle-orm";
import crypto from "crypto";
import { validateBody, validateIntParam } from "../lib/validate";
import { z } from "zod/v4";

const router = Router();

const PAYSTACK_SECRET = process.env.PAYSTACK_SECRET_KEY ?? "";
const PAYSTACK_BASE = "https://api.paystack.co";

function totalInstallments(paymentPlan: string): number {
  if (paymentPlan === "installment_4") return 4;
  if (paymentPlan === "installment_12") return 12;
  return 1;
}

function installmentAmount(totalAmount: number, paymentPlan: string): number {
  const n = totalInstallments(paymentPlan);
  return Math.ceil((totalAmount / n) * 100) / 100; // round up to kobo-safe precision
}

// ─── Initiate Payment ─────────────────────────────────────────────────────────

const initiateSchema = z.object({
  offeringApplicationId: z.number().int().positive(),
  callbackUrl: z.string().url().optional(),
});

router.post("/investor/payments/initiate", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }

  const body = validateBody(req, res, initiateSchema);
  if (!body) return;

  try {
    const investor = await db
      .select({ id: investorsTable.id, fullName: investorsTable.fullName, email: investorsTable.email })
      .from(investorsTable)
      .where(eq(investorsTable.replitUserId, req.user.id))
      .limit(1);
    if (!investor.length) {
      res.status(404).json({ error: "Investor profile not found." });
      return;
    }
    const { id: investorId, fullName, email } = investor[0];

    const appRows = await db
      .select({
        id: offeringApplicationsTable.id,
        offeringId: offeringApplicationsTable.offeringId,
        paymentPlan: offeringApplicationsTable.paymentPlan,
        bedsRequested: offeringApplicationsTable.bedsRequested,
        totalAmount: offeringApplicationsTable.totalAmount,
        status: offeringApplicationsTable.status,
        investorId: offeringApplicationsTable.investorId,
      })
      .from(offeringApplicationsTable)
      .where(
        and(
          eq(offeringApplicationsTable.id, body.offeringApplicationId),
          eq(offeringApplicationsTable.investorId, investorId),
        )
      )
      .limit(1);

    if (!appRows.length) {
      res.status(404).json({ error: "Application not found." });
      return;
    }
    const application = appRows[0];

    if (application.status !== "approved") {
      res.status(400).json({ error: `Payment cannot be initiated for an application with status "${application.status}". Only approved applications can be paid.` });
      return;
    }

    const totalAmount = parseFloat(application.totalAmount);
    const plan = application.paymentPlan;
    const numInstallments = totalInstallments(plan);
    const perInstallment = installmentAmount(totalAmount, plan);

    // Determine next installment number
    const paidPayments = await db
      .select({ installmentNumber: paymentsTable.installmentNumber })
      .from(paymentsTable)
      .where(
        and(
          eq(paymentsTable.offeringApplicationId, application.id),
          eq(paymentsTable.status, "success"),
        )
      )
      .orderBy(desc(paymentsTable.installmentNumber));

    const lastPaid = paidPayments[0]?.installmentNumber ?? 0;

    if (lastPaid >= numInstallments) {
      res.status(400).json({ error: "All installments have already been paid for this application." });
      return;
    }

    const nextInstallment = lastPaid + 1;

    // Also check there isn't already a pending payment for this installment
    const existingPending = await db
      .select({ id: paymentsTable.id })
      .from(paymentsTable)
      .where(
        and(
          eq(paymentsTable.offeringApplicationId, application.id),
          eq(paymentsTable.installmentNumber, nextInstallment),
          eq(paymentsTable.status, "pending"),
        )
      )
      .limit(1);

    if (existingPending.length) {
      res.status(400).json({ error: "A pending payment already exists for this installment. Complete or cancel it first." });
      return;
    }

    // Kobo = amount × 100
    const amountKobo = Math.round(perInstallment * 100);
    const reference = `RES-${application.id}-I${nextInstallment}-${Date.now()}`;

    const paystackPayload: Record<string, unknown> = {
      email,
      amount: amountKobo,
      reference,
      currency: "NGN",
      metadata: {
        offering_application_id: application.id,
        investor_id: investorId,
        investor_name: fullName,
        installment_number: nextInstallment,
        total_installments: numInstallments,
        payment_plan: plan,
      },
    };
    if (body.callbackUrl) paystackPayload.callback_url = body.callbackUrl;

    const psRes = await fetch(`${PAYSTACK_BASE}/transaction/initialize`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${PAYSTACK_SECRET}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(paystackPayload),
    });

    if (!psRes.ok) {
      const errText = await psRes.text();
      req.log.error({ errText }, "Paystack initialization failed");
      res.status(502).json({ error: "Payment gateway error. Please try again." });
      return;
    }

    const psData = (await psRes.json()) as {
      status: boolean;
      data: { authorization_url: string; access_code: string; reference: string };
    };

    if (!psData.status) {
      res.status(502).json({ error: "Payment gateway rejected the request." });
      return;
    }

    // Save pending payment row
    const inserted = await db
      .insert(paymentsTable)
      .values({
        offeringApplicationId: application.id,
        investorId,
        paystackReference: psData.data.reference,
        amount: String(perInstallment),
        installmentNumber: nextInstallment,
        status: "pending",
      })
      .returning();

    res.status(201).json({
      paymentId: inserted[0].id,
      reference: psData.data.reference,
      authorizationUrl: psData.data.authorization_url,
      accessCode: psData.data.access_code,
      amountKobo,
      amount: perInstallment,
      installmentNumber: nextInstallment,
      totalInstallments: numInstallments,
    });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// ─── My Payments ──────────────────────────────────────────────────────────────

router.get("/investor/payments/my-payments", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }

  try {
    const investor = await db
      .select({ id: investorsTable.id })
      .from(investorsTable)
      .where(eq(investorsTable.replitUserId, req.user.id))
      .limit(1);
    if (!investor.length) { res.json([]); return; }

    const rows = await db
      .select({
        id: paymentsTable.id,
        offeringApplicationId: paymentsTable.offeringApplicationId,
        offeringName: offeringsTable.name,
        paystackReference: paymentsTable.paystackReference,
        amount: paymentsTable.amount,
        installmentNumber: paymentsTable.installmentNumber,
        status: paymentsTable.status,
        paidAt: paymentsTable.paidAt,
        createdAt: paymentsTable.createdAt,
        paymentPlan: offeringApplicationsTable.paymentPlan,
      })
      .from(paymentsTable)
      .leftJoin(offeringApplicationsTable, eq(paymentsTable.offeringApplicationId, offeringApplicationsTable.id))
      .leftJoin(offeringsTable, eq(offeringApplicationsTable.offeringId, offeringsTable.id))
      .where(eq(paymentsTable.investorId, investor[0].id))
      .orderBy(desc(paymentsTable.createdAt));

    res.json(rows.map((r) => ({
      ...r,
      amount: parseFloat(r.amount),
    })));
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// ─── Admin: All Payments Report ───────────────────────────────────────────────

router.get("/reports/payments", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }
  const adminRoles = ["super_admin", "university_admin", "property_manager", "finance_officer", "auditor"];
  if (!req.user?.role || !adminRoles.includes(req.user.role)) {
    res.status(403).json({ error: "Forbidden" }); return;
  }
  try {
    const rows = await db
      .select({
        id: paymentsTable.id,
        investorName: investorsTable.fullName,
        investorEmail: investorsTable.email,
        offeringName: offeringsTable.name,
        paystackReference: paymentsTable.paystackReference,
        amount: paymentsTable.amount,
        installmentNumber: paymentsTable.installmentNumber,
        totalInstallments: offeringApplicationsTable.paymentPlan,
        status: paymentsTable.status,
        paidAt: paymentsTable.paidAt,
        createdAt: paymentsTable.createdAt,
      })
      .from(paymentsTable)
      .leftJoin(investorsTable, eq(paymentsTable.investorId, investorsTable.id))
      .leftJoin(offeringApplicationsTable, eq(paymentsTable.offeringApplicationId, offeringApplicationsTable.id))
      .leftJoin(offeringsTable, eq(offeringApplicationsTable.offeringId, offeringsTable.id))
      .orderBy(desc(paymentsTable.createdAt));

    res.json(rows.map((r) => ({
      ...r,
      amount: parseFloat(r.amount),
      paidAt: r.paidAt?.toISOString() ?? null,
      createdAt: r.createdAt.toISOString(),
    })));
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// ─── Paystack Webhook ─────────────────────────────────────────────────────────

router.post("/webhooks/paystack", async (req, res): Promise<void> => {
  const signature = req.headers["x-paystack-signature"] as string | undefined;
  if (!signature) {
    res.status(400).json({ error: "Missing signature" });
    return;
  }

  const rawBody = JSON.stringify(req.body);
  const expectedSig = crypto
    .createHmac("sha512", PAYSTACK_SECRET)
    .update(rawBody)
    .digest("hex");

  if (signature !== expectedSig) {
    res.status(401).json({ error: "Invalid signature" });
    return;
  }

  const event = req.body as { event: string; data: Record<string, unknown> };

  try {
    if (event.event === "charge.success") {
      const data = event.data;
      const reference = data.reference as string;

      // Fetch the pending payment row
      const paymentRows = await db
        .select()
        .from(paymentsTable)
        .where(eq(paymentsTable.paystackReference, reference))
        .limit(1);

      if (!paymentRows.length) {
        req.log.warn({ reference }, "Webhook: payment not found for reference");
        res.sendStatus(200);
        return;
      }

      const payment = paymentRows[0];
      if (payment.status === "success") {
        res.sendStatus(200);
        return;
      }

      const paidAt = new Date();

      await db
        .update(paymentsTable)
        .set({ status: "success", paidAt })
        .where(eq(paymentsTable.id, payment.id));

      // Check if all installments are now paid
      const application = await db
        .select({
          id: offeringApplicationsTable.id,
          offeringId: offeringApplicationsTable.offeringId,
          investorId: offeringApplicationsTable.investorId,
          paymentPlan: offeringApplicationsTable.paymentPlan,
          bedsRequested: offeringApplicationsTable.bedsRequested,
          totalAmount: offeringApplicationsTable.totalAmount,
        })
        .from(offeringApplicationsTable)
        .where(eq(offeringApplicationsTable.id, payment.offeringApplicationId))
        .limit(1);

      if (!application.length) {
        res.sendStatus(200);
        return;
      }
      const app = application[0];

      const numInstallments = totalInstallments(app.paymentPlan);
      const successfulPayments = await db
        .select({ id: paymentsTable.id })
        .from(paymentsTable)
        .where(
          and(
            eq(paymentsTable.offeringApplicationId, app.id),
            eq(paymentsTable.status, "success"),
          )
        );

      const isFullyPaid = successfulPayments.length >= numInstallments;

      if (isFullyPaid) {
        // Mark application as paid
        await db
          .update(offeringApplicationsTable)
          .set({ status: "paid", updatedAt: paidAt })
          .where(eq(offeringApplicationsTable.id, app.id));

        // Get offering → residence
        const offering = await db
          .select({ residenceId: offeringsTable.residenceId })
          .from(offeringsTable)
          .where(eq(offeringsTable.id, app.offeringId))
          .limit(1);

        if (offering.length && offering[0].residenceId) {
          // Create ownership record
          await db.insert(ownershipRecordsTable).values({
            investorId: app.investorId,
            residenceId: offering[0].residenceId,
            offeringId: app.offeringId,
            bedSpacesOwned: app.bedsRequested,
            purchaseDate: paidAt.toISOString().split("T")[0],
            sourceType: "offering",
            amount: app.totalAmount,
            status: "active",
          });
        }

        // Send notice to investor
        await db.insert(noticesTable).values({
          title: "Payment Complete — Investment Confirmed",
          content: `Congratulations! Your full payment for this investment has been received and your ownership record has been created. Welcome to the ResidePro investor community.`,
          status: "published",
          targetUserId: null,
          targetRole: "investor",
        });
      } else {
        // Partial payment notice
        const paidCount = successfulPayments.length;
        await db.insert(noticesTable).values({
          title: `Installment ${paidCount} of ${numInstallments} Received`,
          content: `Payment installment ${paidCount} of ${numInstallments} has been confirmed. ${numInstallments - paidCount} installment(s) remaining.`,
          status: "published",
          targetUserId: null,
          targetRole: "investor",
        });
      }
    } else if (event.event === "charge.dispute.create" || event.event === "transfer.failed") {
      const reference = (event.data.reference ?? event.data.transfer_code) as string | undefined;
      if (reference) {
        await db
          .update(paymentsTable)
          .set({ status: "failed" })
          .where(and(eq(paymentsTable.paystackReference, reference), eq(paymentsTable.status, "pending")));
      }
    }

    res.sendStatus(200);
  } catch (err) {
    req.log.error(err);
    res.sendStatus(500);
  }
});

export default router;
