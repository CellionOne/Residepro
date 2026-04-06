/**
 * Investor Offerings Routes
 *
 * Authenticated investor-only endpoints for browsing offerings and submitting
 * Expressions of Interest (EOI).
 *
 * - GET  /investor/offerings        — list open offerings with full pricing
 * - POST /investor/offerings/:id/apply — submit an EOI for an offering
 * - GET  /investor/offerings/my-applications — investor's own EOI list
 */

import { Router } from "express";
import { db } from "@workspace/db";
import {
  offeringsTable,
  residencesTable,
  investorsTable,
  offeringApplicationsTable,
  systemSettingsTable,
} from "@workspace/db/schema";
import { eq, and, desc } from "drizzle-orm";
import { validateBody, validateIntParam } from "../lib/validate";
import { z } from "zod/v4";

const router = Router();

const applySchema = z.object({
  paymentPlan: z.enum(["full", "installment_4", "installment_12"]),
  bedsRequested: z.number().int().min(1).default(1),
  notes: z.string().optional(),
});

async function getPaymentPlanSettings(): Promise<{ surcharge4x: number; surcharge12x: number }> {
  const rows = await db
    .select({ key: systemSettingsTable.key, value: systemSettingsTable.value })
    .from(systemSettingsTable)
    .where(eq(systemSettingsTable.category, "payment_plans"));

  const map: Record<string, string> = {};
  for (const r of rows) map[r.key] = r.value ?? "";

  return {
    surcharge4x: parseFloat(map["surcharge_4x"] ?? "10"),
    surcharge12x: parseFloat(map["surcharge_12x"] ?? "15"),
  };
}

function computeTotal(
  unitPrice: number,
  bedsRequested: number,
  paymentPlan: string,
  surcharge4x: number,
  surcharge12x: number,
  isTrinityMember: boolean,
): { surchargeRate: number; totalAmount: number } {
  let surchargeRate = 0;
  if (!isTrinityMember) {
    if (paymentPlan === "installment_4") surchargeRate = surcharge4x / 100;
    if (paymentPlan === "installment_12") surchargeRate = surcharge12x / 100;
  }
  const totalAmount = unitPrice * bedsRequested * (1 + surchargeRate);
  return { surchargeRate, totalAmount };
}

const marketplaceSelect = {
  id: offeringsTable.id,
  name: offeringsTable.name,
  residenceId: offeringsTable.residenceId,
  residenceName: residencesTable.name,
  residenceCampus: residencesTable.campus,
  residenceDescription: residencesTable.description,
  residenceAddress: residencesTable.address,
  residenceAmenities: residencesTable.amenities,
  totalBedSpacesAvailable: offeringsTable.totalBedSpacesAvailable,
  trinityQuota: offeringsTable.trinityQuota,
  publicQuota: offeringsTable.publicQuota,
  offeringType: offeringsTable.offeringType,
  unitPricePlaceholder: offeringsTable.unitPricePlaceholder,
  status: offeringsTable.status,
  openingDate: offeringsTable.openingDate,
  closingDate: offeringsTable.closingDate,
  notes: offeringsTable.notes,
};

// GET /investor/offerings — open offerings with full pricing
router.get("/investor/offerings", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }
  try {
    const investor = await db
      .select({ id: investorsTable.id, isTrinityMember: investorsTable.isTrinityMember })
      .from(investorsTable)
      .where(eq(investorsTable.replitUserId, req.user.id))
      .limit(1);
    const isTrinityMember = investor[0]?.isTrinityMember ?? false;

    const { surcharge4x, surcharge12x } = await getPaymentPlanSettings();

    const rows = await db
      .select(marketplaceSelect)
      .from(offeringsTable)
      .leftJoin(residencesTable, eq(offeringsTable.residenceId, residencesTable.id))
      .where(eq(offeringsTable.status, "open"));

    res.json(rows.map((o) => {
      const unitPrice = o.unitPricePlaceholder ? parseFloat(o.unitPricePlaceholder) : 0;
      const fullTotal = unitPrice;
      const inst4Total = isTrinityMember ? unitPrice : unitPrice * (1 + surcharge4x / 100);
      const inst12Total = isTrinityMember ? unitPrice : unitPrice * (1 + surcharge12x / 100);
      return {
        ...o,
        unitPricePlaceholder: unitPrice,
        isTrinityMember,
        pricing: {
          full: { totalPerBed: fullTotal, surchargeRate: 0 },
          installment_4: { totalPerBed: inst4Total, surchargeRate: isTrinityMember ? 0 : surcharge4x / 100 },
          installment_12: { totalPerBed: inst12Total, surchargeRate: isTrinityMember ? 0 : surcharge12x / 100 },
        },
      };
    }));
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /investor/offerings/my-applications — investor's own EOI list
router.get("/investor/offerings/my-applications", async (req, res): Promise<void> => {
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
        id: offeringApplicationsTable.id,
        offeringId: offeringApplicationsTable.offeringId,
        offeringName: offeringsTable.name,
        paymentPlan: offeringApplicationsTable.paymentPlan,
        bedsRequested: offeringApplicationsTable.bedsRequested,
        unitPriceSnapshot: offeringApplicationsTable.unitPriceSnapshot,
        surchargeRate: offeringApplicationsTable.surchargeRate,
        totalAmount: offeringApplicationsTable.totalAmount,
        status: offeringApplicationsTable.status,
        notes: offeringApplicationsTable.notes,
        createdAt: offeringApplicationsTable.createdAt,
      })
      .from(offeringApplicationsTable)
      .leftJoin(offeringsTable, eq(offeringApplicationsTable.offeringId, offeringsTable.id))
      .where(eq(offeringApplicationsTable.investorId, investor[0].id))
      .orderBy(desc(offeringApplicationsTable.createdAt));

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

// POST /investor/offerings/:id/apply — submit an EOI
router.post("/investor/offerings/:id/apply", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) { res.status(401).json({ error: "Unauthorized" }); return; }
  const offeringId = validateIntParam(req, res, "id");
  if (!offeringId) return;

  const body = validateBody(req, res, applySchema);
  if (!body) return;

  try {
    const investor = await db
      .select({ id: investorsTable.id, isTrinityMember: investorsTable.isTrinityMember })
      .from(investorsTable)
      .where(eq(investorsTable.replitUserId, req.user.id))
      .limit(1);
    if (!investor.length) {
      res.status(404).json({ error: "Investor profile not found. Please complete your KYC registration first." });
      return;
    }
    const { id: investorId, isTrinityMember } = investor[0];

    const offering = await db
      .select({ id: offeringsTable.id, unitPricePlaceholder: offeringsTable.unitPricePlaceholder, status: offeringsTable.status })
      .from(offeringsTable)
      .where(and(eq(offeringsTable.id, offeringId), eq(offeringsTable.status, "open")))
      .limit(1);
    if (!offering.length) {
      res.status(404).json({ error: "Offering not found or not currently open." });
      return;
    }

    const unitPrice = offering[0].unitPricePlaceholder ? parseFloat(offering[0].unitPricePlaceholder) : 0;
    if (!unitPrice) {
      res.status(400).json({ error: "This offering does not have a price set. Contact the administrator." });
      return;
    }

    const { surcharge4x, surcharge12x } = await getPaymentPlanSettings();
    const { surchargeRate, totalAmount } = computeTotal(
      unitPrice,
      body.bedsRequested,
      body.paymentPlan,
      surcharge4x,
      surcharge12x,
      isTrinityMember,
    );

    const inserted = await db
      .insert(offeringApplicationsTable)
      .values({
        offeringId,
        investorId,
        paymentPlan: body.paymentPlan,
        bedsRequested: body.bedsRequested,
        unitPriceSnapshot: String(unitPrice),
        surchargeRate: String(surchargeRate),
        totalAmount: String(totalAmount),
        notes: body.notes ?? null,
        status: "pending",
      })
      .returning();

    res.status(201).json({
      ...inserted[0],
      unitPriceSnapshot: parseFloat(inserted[0].unitPriceSnapshot),
      surchargeRate: parseFloat(inserted[0].surchargeRate),
      totalAmount: parseFloat(inserted[0].totalAmount),
    });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
