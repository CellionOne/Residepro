import { Router } from "express";
import { z } from "zod/v4";
import { db } from "@workspace/db";
import {
  ownershipRecordsTable,
  investorsTable,
  residencesTable,
  insertOwnershipRecordSchema,
} from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";
import { validateBody, validateIntParam, validateQuery } from "../lib/validate";

const router = Router();

const ownershipQuerySchema = z.object({
  investorId: z.coerce.number().optional(),
  residenceId: z.coerce.number().optional(),
});

const updateOwnershipSchema = insertOwnershipRecordSchema.partial();

type OwnershipRow = typeof ownershipRecordsTable.$inferSelect;

const formatOwnership = (r: OwnershipRow & { investorName?: string | null; residenceName?: string | null; bedsPerRoom?: number | null }) => ({
  ...r,
  amount: r.amount ? parseFloat(r.amount) : null,
  roomEquivalentOwned: r.bedSpacesOwned / (r.bedsPerRoom ?? 6),
});

router.get("/ownership", async (req, res): Promise<void> => {
  const query = validateQuery(req, res, ownershipQuerySchema);
  if (!query) return;
  try {
    const conditions = [];
    if (query.investorId) conditions.push(eq(ownershipRecordsTable.investorId, query.investorId));
    if (query.residenceId) conditions.push(eq(ownershipRecordsTable.residenceId, query.residenceId));

    const rows = await db
      .select({
        id: ownershipRecordsTable.id,
        investorId: ownershipRecordsTable.investorId,
        investorName: investorsTable.fullName,
        residenceId: ownershipRecordsTable.residenceId,
        residenceName: residencesTable.name,
        bedsPerRoom: residencesTable.bedsPerRoom,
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
  const body = validateBody(req, res, insertOwnershipRecordSchema);
  if (!body) return;
  try {
    const inserted = await db.insert(ownershipRecordsTable).values(body).returning();
    res.status(201).json(formatOwnership(inserted[0]));
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/ownership/:id", async (req, res): Promise<void> => {
  const id = validateIntParam(req, res, "id");
  if (!id) return;
  try {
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

router.delete("/ownership/:id", async (req, res): Promise<void> => {
  const id = validateIntParam(req, res, "id");
  if (!id) return;
  try {
    await db.delete(ownershipRecordsTable).where(eq(ownershipRecordsTable.id, id));
    res.status(204).send();
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/ownership/:id", async (req, res): Promise<void> => {
  const id = validateIntParam(req, res, "id");
  if (!id) return;
  const body = validateBody(req, res, updateOwnershipSchema);
  if (!body) return;
  try {
    const updated = await db
      .update(ownershipRecordsTable)
      .set(body)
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
