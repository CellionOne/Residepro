import { Router } from "express";
import { db } from "@workspace/db";
import {
  ownershipRecordsTable,
  investorsTable,
  residencesTable,
} from "@workspace/db/schema";
import { eq, and, sql } from "drizzle-orm";

const router = Router();

const formatOwnership = (r: any) => ({
  ...r,
  amount: r.amount ? parseFloat(r.amount) : null,
  roomEquivalentOwned: r.bedSpacesOwned / 6,
});

router.get("/ownership", async (req, res): Promise<void> => {
  try {
    const { investorId, residenceId } = req.query;
    const conditions = [];
    if (investorId) conditions.push(eq(ownershipRecordsTable.investorId, parseInt(investorId as string)));
    if (residenceId) conditions.push(eq(ownershipRecordsTable.residenceId, parseInt(residenceId as string)));

    const rows = await db
      .select({
        id: ownershipRecordsTable.id,
        investorId: ownershipRecordsTable.investorId,
        investorName: investorsTable.fullName,
        residenceId: ownershipRecordsTable.residenceId,
        residenceName: residencesTable.name,
        offeringId: ownershipRecordsTable.offeringId,
        bedSpacesOwned: ownershipRecordsTable.bedSpacesOwned,
        purchaseDate: ownershipRecordsTable.purchaseDate,
        sourceType: ownershipRecordsTable.sourceType,
        amount: ownershipRecordsTable.amount,
        status: ownershipRecordsTable.status,
        notes: ownershipRecordsTable.notes,
        createdAt: ownershipRecordsTable.createdAt,
      })
      .from(ownershipRecordsTable)
      .leftJoin(investorsTable, eq(ownershipRecordsTable.investorId, investorsTable.id))
      .leftJoin(residencesTable, eq(ownershipRecordsTable.residenceId, residencesTable.id))
      .where(conditions.length ? and(...conditions) : undefined);

    res.json(rows.map(formatOwnership));
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/ownership", async (req, res): Promise<void> => {
  try {
    const inserted = await db
      .insert(ownershipRecordsTable)
      .values(req.body)
      .returning();
    res.status(201).json(formatOwnership(inserted[0]));
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/ownership/:id", async (req, res): Promise<void> => {
  try {
    const id = parseInt(req.params.id);
    const rows = await db
      .select()
      .from(ownershipRecordsTable)
      .where(eq(ownershipRecordsTable.id, id));
    if (!rows.length) {
      res.status(404).json({ error: "Not found" });
      return;
    }
    res.json(formatOwnership(rows[0]));
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/ownership/:id", async (req, res): Promise<void> => {
  try {
    const id = parseInt(req.params.id);
    const updated = await db
      .update(ownershipRecordsTable)
      .set(req.body)
      .where(eq(ownershipRecordsTable.id, id))
      .returning();
    if (!updated.length) {
      res.status(404).json({ error: "Not found" });
      return;
    }
    res.json(formatOwnership(updated[0]));
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
