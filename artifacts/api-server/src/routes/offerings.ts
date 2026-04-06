import { Router } from "express";
import { db } from "@workspace/db";
import { offeringsTable, residencesTable } from "@workspace/db/schema";
import { eq, sql } from "drizzle-orm";

const router = Router();

router.get("/offerings", async (req, res): Promise<void> => {
  try {
    const rows = await db
      .select({
        id: offeringsTable.id,
        name: offeringsTable.name,
        residenceId: offeringsTable.residenceId,
        residenceName: residencesTable.name,
        totalBedSpacesAvailable: offeringsTable.totalBedSpacesAvailable,
        excoQuota: offeringsTable.excoQuota,
        publicQuota: offeringsTable.publicQuota,
        bedsPerRoomRef: offeringsTable.bedsPerRoomRef,
        unitPricePlaceholder: offeringsTable.unitPricePlaceholder,
        status: offeringsTable.status,
        openingDate: offeringsTable.openingDate,
        closingDate: offeringsTable.closingDate,
        notes: offeringsTable.notes,
        createdAt: offeringsTable.createdAt,
        updatedAt: offeringsTable.updatedAt,
      })
      .from(offeringsTable)
      .leftJoin(residencesTable, eq(offeringsTable.residenceId, residencesTable.id));
    res.json(rows.map(r => ({
      ...r,
      unitPricePlaceholder: r.unitPricePlaceholder ? parseFloat(r.unitPricePlaceholder) : null,
    })));
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/offerings", async (req, res): Promise<void> => {
  try {
    const inserted = await db
      .insert(offeringsTable)
      .values(req.body)
      .returning();
    res.status(201).json({ ...inserted[0], unitPricePlaceholder: inserted[0].unitPricePlaceholder ? parseFloat(inserted[0].unitPricePlaceholder) : null });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/offerings/:id", async (req, res): Promise<void> => {
  try {
    const id = parseInt(req.params.id);
    const rows = await db
      .select({
        id: offeringsTable.id,
        name: offeringsTable.name,
        residenceId: offeringsTable.residenceId,
        residenceName: residencesTable.name,
        totalBedSpacesAvailable: offeringsTable.totalBedSpacesAvailable,
        excoQuota: offeringsTable.excoQuota,
        publicQuota: offeringsTable.publicQuota,
        bedsPerRoomRef: offeringsTable.bedsPerRoomRef,
        unitPricePlaceholder: offeringsTable.unitPricePlaceholder,
        status: offeringsTable.status,
        openingDate: offeringsTable.openingDate,
        closingDate: offeringsTable.closingDate,
        notes: offeringsTable.notes,
        createdAt: offeringsTable.createdAt,
        updatedAt: offeringsTable.updatedAt,
      })
      .from(offeringsTable)
      .leftJoin(residencesTable, eq(offeringsTable.residenceId, residencesTable.id))
      .where(eq(offeringsTable.id, id));
    if (!rows.length) {
      res.status(404).json({ error: "Not found" });
      return;
    }
    const r = rows[0];
    res.json({ ...r, unitPricePlaceholder: r.unitPricePlaceholder ? parseFloat(r.unitPricePlaceholder) : null });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/offerings/:id", async (req, res): Promise<void> => {
  try {
    const id = parseInt(req.params.id);
    const updated = await db
      .update(offeringsTable)
      .set({ ...req.body, updatedAt: new Date() })
      .where(eq(offeringsTable.id, id))
      .returning();
    if (!updated.length) {
      res.status(404).json({ error: "Not found" });
      return;
    }
    const r = updated[0];
    res.json({ ...r, unitPricePlaceholder: r.unitPricePlaceholder ? parseFloat(r.unitPricePlaceholder) : null });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
