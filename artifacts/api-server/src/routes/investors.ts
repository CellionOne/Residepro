import { Router } from "express";
import { db } from "@workspace/db";
import {
  investorsTable,
  ownershipRecordsTable,
  investorStatementsTable,
  residencesTable,
  insertInvestorSchema,
} from "@workspace/db/schema";
import { eq, sql } from "drizzle-orm";
import { validateBody, validateIntParam } from "../lib/validate";

const router = Router();

const updateInvestorSchema = insertInvestorSchema.partial();

router.get("/investors", async (req, res): Promise<void> => {
  try {
    const rows = await db.select().from(investorsTable);
    res.json(rows);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/investors", async (req, res): Promise<void> => {
  const body = validateBody(req, res, insertInvestorSchema);
  if (!body) return;
  try {
    const inserted = await db.insert(investorsTable).values(body).returning();
    res.status(201).json(inserted[0]);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/investors/:id", async (req, res): Promise<void> => {
  const id = validateIntParam(req, res, "id");
  if (!id) return;
  try {
    const rows = await db.select().from(investorsTable).where(eq(investorsTable.id, id));
    if (!rows.length) {
      res.status(404).json({ error: "Not found" });
      return;
    }
    res.json(rows[0]);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/investors/:id", async (req, res): Promise<void> => {
  const id = validateIntParam(req, res, "id");
  if (!id) return;
  const body = validateBody(req, res, updateInvestorSchema);
  if (!body) return;
  try {
    const updated = await db
      .update(investorsTable)
      .set({ ...body, updatedAt: new Date() })
      .where(eq(investorsTable.id, id))
      .returning();
    if (!updated.length) {
      res.status(404).json({ error: "Not found" });
      return;
    }
    res.json(updated[0]);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/investors/:id", async (req, res): Promise<void> => {
  const id = validateIntParam(req, res, "id");
  if (!id) return;
  try {
    await db.delete(investorsTable).where(eq(investorsTable.id, id));
    res.status(204).send();
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/investors/:id/portfolio", async (req, res): Promise<void> => {
  const id = validateIntParam(req, res, "id");
  if (!id) return;
  try {
    const investor = await db.select().from(investorsTable).where(eq(investorsTable.id, id));
    if (!investor.length) {
      res.status(404).json({ error: "Not found" });
      return;
    }

    const ownership = await db
      .select({
        id: ownershipRecordsTable.id,
        investorId: ownershipRecordsTable.investorId,
        residenceId: ownershipRecordsTable.residenceId,
        offeringId: ownershipRecordsTable.offeringId,
        bedSpacesOwned: ownershipRecordsTable.bedSpacesOwned,
        purchaseDate: ownershipRecordsTable.purchaseDate,
        sourceType: ownershipRecordsTable.sourceType,
        amount: ownershipRecordsTable.amount,
        status: ownershipRecordsTable.status,
        notes: ownershipRecordsTable.notes,
        createdAt: ownershipRecordsTable.createdAt,
        residenceName: residencesTable.name,
        bedsPerRoom: residencesTable.bedsPerRoom,
        roomEquivalentOwned: sql<number>`(${ownershipRecordsTable.bedSpacesOwned}::float / COALESCE(${residencesTable.bedsPerRoom}, 6))`,
      })
      .from(ownershipRecordsTable)
      .leftJoin(residencesTable, eq(ownershipRecordsTable.residenceId, residencesTable.id))
      .where(eq(ownershipRecordsTable.investorId, id));

    const statements = await db
      .select()
      .from(investorStatementsTable)
      .where(eq(investorStatementsTable.investorId, id))
      .limit(5);

    const totalBeds = ownership.reduce((sum, o) => sum + o.bedSpacesOwned, 0);
    const totalRoomEquiv = ownership.reduce((sum, o) => sum + Number(o.roomEquivalentOwned), 0);
    const residenceCount = new Set(ownership.map((o) => o.residenceId)).size;

    res.json({
      investorId: id,
      investorName: investor[0].fullName,
      isTrinityMember: investor[0].isTrinityMember ?? false,
      totalBedSpacesOwned: totalBeds,
      roomEquivalentOwned: totalRoomEquiv,
      residenceCount,
      ownershipRecords: ownership,
      latestStatements: statements,
    });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
