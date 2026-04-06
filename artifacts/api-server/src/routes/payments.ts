import { Router } from "express";
import { db } from "@workspace/db";
import {
  investorsTable,
  offeringApplicationsTable,
  offeringsTable,
  paymentsTable,
} from "@workspace/db/schema";
import { eq, and, desc } from "drizzle-orm";
import { validateBody } from "../lib/validate";
import { z } from "zod/v4";

const router = Router();

const PAYSTACK_SECRET = process.env.PAYSTACK_SECRET_KEY;
const PAYSTACK_BASE = "https://api.paystack.co";

export function totalInstallments(paymentPlan: string): number {
  if (paymentPlan === "installment_4") return 4;
  if (paymentPlan === "installment_12") return 12;
  return 1;
}

function installmentAmount(totalAmount: number, paymentPlan: string, installmentNumber: number, alreadyPaidTotal: number): number {
  const n = totalInstallments(paymentPlan);
  const isLastInstallment = installmentNumber === n;
  if (isLastInstallment) {
    // Final installment = exact remainder to ensure total paid == totalAmount
    const baseInstallment = Math.floor((totalAmount / n) * 100) / 100;
    const alreadyPaid = alreadyPaidTotal + (installmentNumber - 1) * baseInstallment;
    const residual = Math.round((totalAmount - alreadyPaid) * 100) / 100;
    return residual > 0 ? residual : baseInstallment;
  }
  return Math.floor((totalAmount / n) * 100) / 100;
}

const initiateSchema = z.object({
  offeringApplicationId: z.number().int().positive(),
  callbackUrl: z.string().url().optional(),
});

router.post("/investor/payments/initiate", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }
  if (!PAYSTACK_SECRET) { res.status(503).json({ error: "Payment gateway not configured." }); return; }

  const body = validateBody(req, res, initiateSchema);
  if (!body) return;

  try {
    const investor = await db
      .select({ id: investorsTable.id, fullName: investorsTable.fullName, email: investorsTable.email })
      .from(investorsTable)
      .where(eq(investorsTable.replitUserId, req.user.id))
      .limit(1);
    if (!investor.length) { res.status(404).json({ error: "Investor profile not found." }); return; }
    const { id: investorId, fullName, email } = investor[0];

    const appRows = await db
      .select({
        id: offeringApplicationsTable.id,
        offeringId: offeringApplicationsTable.offeringId,
        paymentPlan: offeringApplicationsTable.paymentPlan,
        bedsRequested: offeringApplicationsTable.bedsRequested,
        totalAmount: offeringApplicationsTable.totalAmount,
        status: offeringApplicationsTable.status,
      })
      .from(offeringApplicationsTable)
      .where(and(
        eq(offeringApplicationsTable.id, body.offeringApplicationId),
        eq(offeringApplicationsTable.investorId, investorId),
      ))
      .limit(1);

    if (!appRows.length) { res.status(404).json({ error: "Application not found." }); return; }
    const application = appRows[0];

    if (application.status !== "approved") {
      res.status(400).json({ error: `Cannot initiate payment: application status is "${application.status}". Only approved applications can be paid.` });
      return;
    }

    const totalAmount = parseFloat(application.totalAmount);
    const plan = application.paymentPlan;
    const numInstallments = totalInstallments(plan);

    const paidPayments = await db
      .select({ installmentNumber: paymentsTable.installmentNumber, amount: paymentsTable.amount })
      .from(paymentsTable)
      .where(and(
        eq(paymentsTable.offeringApplicationId, application.id),
        eq(paymentsTable.status, "success"),
      ))
      .orderBy(desc(paymentsTable.installmentNumber));

    const lastPaid = paidPayments[0]?.installmentNumber ?? 0;

    if (lastPaid >= numInstallments) {
      res.status(400).json({ error: "All installments have already been paid." });
      return;
    }

    const nextInstallment = lastPaid + 1;
    const alreadyPaidTotal = paidPayments.reduce((sum, p) => sum + parseFloat(p.amount), 0);
    const perInstallment = installmentAmount(totalAmount, plan, nextInstallment, alreadyPaidTotal);

    const existingPending = await db
      .select({ id: paymentsTable.id })
      .from(paymentsTable)
      .where(and(
        eq(paymentsTable.offeringApplicationId, application.id),
        eq(paymentsTable.installmentNumber, nextInstallment),
        eq(paymentsTable.status, "pending"),
      ))
      .limit(1);

    if (existingPending.length) {
      res.status(400).json({ error: "A pending payment exists for this installment. Complete it before initiating another." });
      return;
    }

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
      req.log.error({ status: psRes.status }, "Paystack initialization failed");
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

    res.json(rows.map((r) => ({ ...r, amount: parseFloat(r.amount) })));
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/reports/payments", async (req, res): Promise<void> => {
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

export default router;
