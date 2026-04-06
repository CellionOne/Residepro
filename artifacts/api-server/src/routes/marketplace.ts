import { Router } from "express";
import { db } from "@workspace/db";
import { offeringsTable, residencesTable } from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";
import { validateIntParam } from "../lib/validate";

const router = Router();

const fmt = (r: Record<string, unknown>) => ({
  ...r,
  unitPricePlaceholder: r.unitPricePlaceholder ? parseFloat(r.unitPricePlaceholder as string) : null,
});

const marketplaceSelect = {
  id: offeringsTable.id,
  name: offeringsTable.name,
  residenceId: offeringsTable.residenceId,
  residenceName: residencesTable.name,
  residenceDescription: residencesTable.description,
  residenceCampus: residencesTable.campus,
  residenceAddress: residencesTable.address,
  residenceAmenities: residencesTable.amenities,
  residenceGenderDesignation: residencesTable.genderDesignation,
  totalBedSpacesAvailable: offeringsTable.totalBedSpacesAvailable,
  trinityQuota: offeringsTable.trinityQuota,
  publicQuota: offeringsTable.publicQuota,
  bedsPerRoomRef: offeringsTable.bedsPerRoomRef,
  offeringType: offeringsTable.offeringType,
  unitPricePlaceholder: offeringsTable.unitPricePlaceholder,
  status: offeringsTable.status,
  openingDate: offeringsTable.openingDate,
  closingDate: offeringsTable.closingDate,
  notes: offeringsTable.notes,
};

// GET /marketplace/offerings — list open offerings for investors
router.get("/marketplace/offerings", async (req, res): Promise<void> => {
  try {
    const rows = await db
      .select(marketplaceSelect)
      .from(offeringsTable)
      .leftJoin(residencesTable, eq(offeringsTable.residenceId, residencesTable.id))
      .where(eq(offeringsTable.status, "open"));
    res.json(rows.map(fmt));
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /marketplace/offerings/:id — single offering detail for investors
router.get("/marketplace/offerings/:id", async (req, res): Promise<void> => {
  const id = validateIntParam(req, res, "id");
  if (!id) return;
  try {
    const rows = await db
      .select(marketplaceSelect)
      .from(offeringsTable)
      .leftJoin(residencesTable, eq(offeringsTable.residenceId, residencesTable.id))
      .where(and(eq(offeringsTable.id, id), eq(offeringsTable.status, "open")));
    if (!rows.length) {
      res.status(404).json({ error: "Offering not found or not available" });
      return;
    }
    res.json(fmt(rows[0]));
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
