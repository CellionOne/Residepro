import { Router } from "express";
import crypto from "crypto";
import { db } from "@workspace/db";
import {
  paymentsTable,
  offeringApplicationsTable,
  offeringsTable,
  investorsTable,
  ownershipRecordsTable,
  noticesTable,
} from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";
import { totalInstallments } from "./payments";

const router = Router();

const PAYSTACK_SECRET = process.env.PAYSTACK_SECRET_KEY;

router.post("/", async (req, res): Promise<void> => {
  if (!PAYSTACK_SECRET) {
    console.error("[webhook-paystack] PAYSTACK_SECRET_KEY is not configured — rejecting all webhook calls");
    res.status(500).json({ error: "Payment webhook not configured" });
    return;
  }

  const signature = req.headers["x-paystack-signature"] as string | undefined;
  if (!signature) { res.status(400).json({ error: "Missing signature" }); return; }

  const rawBody = req.body as Buffer;
  const expectedSig = crypto
    .createHmac("sha512", PAYSTACK_SECRET)
    .update(rawBody)
    .digest("hex");

  if (signature !== expectedSig) { res.status(401).json({ error: "Invalid signature" }); return; }

  let event: { event: string; data: Record<string, unknown> };
  try {
    event = JSON.parse(rawBody.toString("utf8"));
  } catch {
    res.status(400).json({ error: "Invalid JSON body" });
    return;
  }

  try {
    if (event.event === "charge.success") {
      await handleChargeSuccess(event.data);
    } else if (event.event === "charge.failed") {
      await handleChargeFailed(event.data);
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
    console.error("[webhook-paystack] error", err);
    res.sendStatus(500);
  }
});

async function handleChargeSuccess(data: Record<string, unknown>): Promise<void> {
  const reference = data.reference as string;

  const paymentRows = await db
    .select()
    .from(paymentsTable)
    .where(eq(paymentsTable.paystackReference, reference))
    .limit(1);

  if (!paymentRows.length) return;

  const payment = paymentRows[0];
  if (payment.status === "success") return;

  const paidAt = new Date();
  // Only transition pending -> success; prevents late/duplicate events from re-triggering finalization
  const updated = await db
    .update(paymentsTable)
    .set({ status: "success", paidAt })
    .where(and(eq(paymentsTable.id, payment.id), eq(paymentsTable.status, "pending")))
    .returning({ id: paymentsTable.id });

  if (!updated.length) return; // Payment already processed by a concurrent webhook call

  // Update offering application with installment progress immediately
  await db
    .update(offeringApplicationsTable)
    .set({ lastPaidAt: paidAt, updatedAt: paidAt })
    .where(eq(offeringApplicationsTable.id, payment.offeringApplicationId));

  const appRows = await db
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

  if (!appRows.length) return;
  const app = appRows[0];

  const numInstallments = totalInstallments(app.paymentPlan);
  const successPayments = await db
    .select({ installmentNumber: paymentsTable.installmentNumber, amount: paymentsTable.amount })
    .from(paymentsTable)
    .where(and(eq(paymentsTable.offeringApplicationId, app.id), eq(paymentsTable.status, "success")));

  // Count distinct installment numbers covered by successful payments
  const distinctInstallments = new Set(successPayments.map((p) => p.installmentNumber)).size;
  const isFullyPaid = distinctInstallments >= numInstallments;

  // Persist installment progress to the application record
  await db
    .update(offeringApplicationsTable)
    .set({ installmentsPaid: distinctInstallments, updatedAt: paidAt })
    .where(eq(offeringApplicationsTable.id, app.id));

  const investorRows = await db
    .select({ replitUserId: investorsTable.replitUserId })
    .from(investorsTable)
    .where(eq(investorsTable.id, app.investorId))
    .limit(1);
  const investorUserId = investorRows[0]?.replitUserId ?? null;

  if (isFullyPaid) {
    await db
      .update(offeringApplicationsTable)
      .set({ status: "paid", updatedAt: paidAt })
      .where(eq(offeringApplicationsTable.id, app.id));

    const offeringRows = await db
      .select({ residenceId: offeringsTable.residenceId })
      .from(offeringsTable)
      .where(eq(offeringsTable.id, app.offeringId))
      .limit(1);

    if (offeringRows.length && offeringRows[0].residenceId) {
      // Guard against duplicate ownership records from duplicate webhook calls
      const existingOwnership = await db
        .select({ id: ownershipRecordsTable.id })
        .from(ownershipRecordsTable)
        .where(and(
          eq(ownershipRecordsTable.investorId, app.investorId),
          eq(ownershipRecordsTable.offeringId, app.offeringId),
        ))
        .limit(1);

      if (!existingOwnership.length) {
        await db.insert(ownershipRecordsTable).values({
          investorId: app.investorId,
          residenceId: offeringRows[0].residenceId,
          offeringId: app.offeringId,
          bedSpacesOwned: app.bedsRequested,
          purchaseDate: paidAt.toISOString().split("T")[0],
          sourceType: "offering",
          amount: app.totalAmount,
          status: "active",
        });
      }
    }

    await db.insert(noticesTable).values({
      title: "Payment Complete — Investment Confirmed",
      content: "Your full payment has been received and your ownership record has been created.",
      status: "published",
      targetUserId: investorUserId,
      targetRole: null,
    });
  } else {
    await db.insert(noticesTable).values({
      title: `Installment ${distinctInstallments} of ${numInstallments} Received`,
      content: `Installment ${distinctInstallments} of ${numInstallments} confirmed. ${numInstallments - distinctInstallments} remaining.`,
      status: "published",
      targetUserId: investorUserId,
      targetRole: null,
    });
  }
}

async function handleChargeFailed(data: Record<string, unknown>): Promise<void> {
  const reference = data.reference as string | undefined;
  if (!reference) return;
  await db
    .update(paymentsTable)
    .set({ status: "failed" })
    .where(and(eq(paymentsTable.paystackReference, reference), eq(paymentsTable.status, "pending")));
}

export default router;
