import { Router } from "express";
import { db } from "@workspace/db";
import { offeringsTable, residencesTable, insertOfferingSchema } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { validateBody, validateIntParam } from "../lib/validate";

const router = Router();

const updateOfferingSchema = insertOfferingSchema.partial();

const fmt = (r: Record<string, unknown>) => ({
  ...r,
  unitPricePlaceholder: r.unitPricePlaceholder ? parseFloat(r.unitPricePlaceholder as string) : null,
});

const offeringSelect = {
  id: offeringsTable.id,
  name: offeringsTable.name,
  residenceId: offeringsTable.residenceId,
  residenceName: residencesTable.name,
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
  createdAt: offeringsTable.createdAt,
  updatedAt: offeringsTable.updatedAt,
};

router.get("/offerings", async (req, res): Promise<void> => {
  try {
    const rows = await db
      .select(offeringSelect)
      .from(offeringsTable)
      .leftJoin(residencesTable, eq(offeringsTable.residenceId, residencesTable.id));
    res.json(rows.map(fmt));
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/offerings", async (req, res): Promise<void> => {
  const body = validateBody(req, res, insertOfferingSchema);
  if (!body) return;
  try {
    const inserted = await db.insert(offeringsTable).values(body).returning();
    res.status(201).json(fmt(inserted[0]));
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/offerings/:id", async (req, res): Promise<void> => {
  const id = validateIntParam(req, res, "id");
  if (!id) return;
  try {
    const rows = await db
      .select(offeringSelect)
      .from(offeringsTable)
      .leftJoin(residencesTable, eq(offeringsTable.residenceId, residencesTable.id))
      .where(eq(offeringsTable.id, id));
    if (!rows.length) {
      res.status(404).json({ error: "Not found" });
      return;
    }
    res.json(fmt(rows[0]));
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/offerings/:id", async (req, res): Promise<void> => {
  const id = validateIntParam(req, res, "id");
  if (!id) return;
  const body = validateBody(req, res, updateOfferingSchema);
  if (!body) return;
  try {
    const updated = await db
      .update(offeringsTable)
      .set({ ...body, updatedAt: new Date() })
      .where(eq(offeringsTable.id, id))
      .returning();
    if (!updated.length) {
      res.status(404).json({ error: "Not found" });
      return;
    }
    res.json(fmt(updated[0]));
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/offerings/:id", async (req, res): Promise<void> => {
  const id = validateIntParam(req, res, "id");
  if (!id) return;
  try {
    await db.delete(offeringsTable).where(eq(offeringsTable.id, id));
    res.status(204).send();
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
