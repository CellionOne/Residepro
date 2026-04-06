/**
 * Admin Offering Applications Routes
 *
 * - GET /offerings/:id/applications       — list all EOIs for an offering (admin + finance)
 * - PUT /offerings/applications/:id       — update EOI status (approve/reject)
 */

import { Router } from "express";
import { db } from "@workspace/db";
import {
  offeringApplicationsTable,
  investorsTable,
} from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { validateBody, validateIntParam } from "../lib/validate";
import { z } from "zod/v4";

const router = Router();

const updateApplicationSchema = z.object({
  status: z.enum(["pending", "approved", "paid", "rejected"]),
  notes: z.string().optional(),
});

// GET /offerings/:id/applications — list EOIs for a specific offering
router.get("/offerings/:id/applications", async (req, res): Promise<void> => {
  const offeringId = validateIntParam(req, res, "id");
  if (!offeringId) return;

  try {
    const rows = await db
      .select({
        id: offeringApplicationsTable.id,
        offeringId: offeringApplicationsTable.offeringId,
        investorId: offeringApplicationsTable.investorId,
        investorName: investorsTable.fullName,
        investorEmail: investorsTable.email,
        isTrinityMember: investorsTable.isTrinityMember,
        paymentPlan: offeringApplicationsTable.paymentPlan,
        bedsRequested: offeringApplicationsTable.bedsRequested,
        unitPriceSnapshot: offeringApplicationsTable.unitPriceSnapshot,
        surchargeRate: offeringApplicationsTable.surchargeRate,
        totalAmount: offeringApplicationsTable.totalAmount,
        status: offeringApplicationsTable.status,
        notes: offeringApplicationsTable.notes,
        createdAt: offeringApplicationsTable.createdAt,
        updatedAt: offeringApplicationsTable.updatedAt,
      })
      .from(offeringApplicationsTable)
      .leftJoin(investorsTable, eq(offeringApplicationsTable.investorId, investorsTable.id))
      .where(eq(offeringApplicationsTable.offeringId, offeringId));

    res.json(rows.map((r) => ({
      ...r,
      unitPriceSnapshot: parseFloat(r.unitPriceSnapshot),
      surchargeRate: parseFloat(r.surchargeRate),
      totalAmount: parseFloat(r.totalAmount),
    })));
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// PUT /offerings/applications/:id — update EOI status
router.put("/offerings/applications/:id", async (req, res): Promise<void> => {
  const id = validateIntParam(req, res, "id");
  if (!id) return;

  const body = validateBody(req, res, updateApplicationSchema);
  if (!body) return;

  try {
    const updated = await db
      .update(offeringApplicationsTable)
      .set({ status: body.status, notes: body.notes ?? null, updatedAt: new Date() })
      .where(eq(offeringApplicationsTable.id, id))
      .returning();

    if (!updated.length) {
      res.status(404).json({ error: "Application not found" });
      return;
    }

    const r = updated[0];
    res.json({
      ...r,
      unitPriceSnapshot: parseFloat(r.unitPriceSnapshot),
      surchargeRate: parseFloat(r.surchargeRate),
      totalAmount: parseFloat(r.totalAmount),
    });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
