import { Router } from "express";
import { z } from "zod/v4";
import { db } from "@workspace/db";
import {
  investorStatementsTable,
  investorsTable,
  residencesTable,
  financialPeriodsTable,
  ownershipRecordsTable,
  revenueRecordsTable,
  expenseRecordsTable,
  bedSpacesTable,
  insertInvestorStatementSchema,
} from "@workspace/db/schema";
import { eq, and, sql } from "drizzle-orm";
import { validateBody, validateIntParam, validateQuery } from "../lib/validate";

const router = Router();

const updateStatementSchema = insertInvestorStatementSchema.partial();

const statementQuerySchema = z.object({
  investorId: z.coerce.number().optional(),
  periodId: z.coerce.number().optional(),
  residenceId: z.coerce.number().optional(),
});

const generateStatementSchema = z.object({
  periodId: z.number(),
  residenceId: z.number(),
  investorId: z.number().optional(),
});

const fmtStatement = (r: Record<string, unknown>) => ({
  ...r,
  roomEquivalentOwned: r.roomEquivalentOwned ? parseFloat(r.roomEquivalentOwned as string) : 0,
  ownershipSharePercent: r.ownershipSharePercent ? parseFloat(r.ownershipSharePercent as string) : 0,
  occupancyRate: r.occupancyRate ? parseFloat(r.occupancyRate as string) : 0,
  grossRevenue: r.grossRevenue ? parseFloat(r.grossRevenue as string) : 0,
  totalDeductions: r.totalDeductions ? parseFloat(r.totalDeductions as string) : 0,
  netDistributable: r.netDistributable ? parseFloat(r.netDistributable as string) : 0,
  investorAmount: r.investorAmount ? parseFloat(r.investorAmount as string) : 0,
});

const statementSelect = {
  id: investorStatementsTable.id,
  investorId: investorStatementsTable.investorId,
  investorName: investorsTable.fullName,
  residenceId: investorStatementsTable.residenceId,
  residenceName: residencesTable.name,
  periodId: investorStatementsTable.periodId,
  periodLabel: financialPeriodsTable.periodLabel,
  bedSpacesOwned: investorStatementsTable.bedSpacesOwned,
  roomEquivalentOwned: investorStatementsTable.roomEquivalentOwned,
  ownershipSharePercent: investorStatementsTable.ownershipSharePercent,
  occupancyRate: investorStatementsTable.occupancyRate,
  grossRevenue: investorStatementsTable.grossRevenue,
  totalDeductions: investorStatementsTable.totalDeductions,
  netDistributable: investorStatementsTable.netDistributable,
  investorAmount: investorStatementsTable.investorAmount,
  status: investorStatementsTable.status,
  generatedAt: investorStatementsTable.generatedAt,
  notes: investorStatementsTable.notes,
};

router.get("/statements", async (req, res): Promise<void> => {
  const query = validateQuery(req, res, statementQuerySchema);
  if (!query) return;
  try {
    const conditions = [];
    if (query.investorId) conditions.push(eq(investorStatementsTable.investorId, query.investorId));
    if (query.periodId) conditions.push(eq(investorStatementsTable.periodId, query.periodId));
    if (query.residenceId) conditions.push(eq(investorStatementsTable.residenceId, query.residenceId));

    const rows = await db
      .select(statementSelect)
      .from(investorStatementsTable)
      .leftJoin(investorsTable, eq(investorStatementsTable.investorId, investorsTable.id))
      .leftJoin(residencesTable, eq(investorStatementsTable.residenceId, residencesTable.id))
      .leftJoin(financialPeriodsTable, eq(investorStatementsTable.periodId, financialPeriodsTable.id))
      .where(conditions.length ? and(...conditions) : undefined);

    res.json(rows.map(fmtStatement));
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/statements", async (req, res): Promise<void> => {
  const body = validateBody(req, res, generateStatementSchema);
  if (!body) return;
  try {
    const { periodId, residenceId, investorId } = body;

    const period = await db.select().from(financialPeriodsTable).where(eq(financialPeriodsTable.id, periodId));
    if (!period.length) {
      res.status(404).json({ error: "Period not found" });
      return;
    }

    const residenceRows = await db.select({ bedsPerRoom: residencesTable.bedsPerRoom }).from(residencesTable).where(eq(residencesTable.id, residenceId));
    const bedsPerRoom = residenceRows[0]?.bedsPerRoom ?? 6;

    const [revResult, expResult] = await Promise.all([
      db
        .select({ total: sql<string>`coalesce(sum(amount), 0)` })
        .from(revenueRecordsTable)
        .where(and(eq(revenueRecordsTable.periodId, periodId), eq(revenueRecordsTable.residenceId, residenceId))),
      db
        .select({ total: sql<string>`coalesce(sum(amount), 0)` })
        .from(expenseRecordsTable)
        .where(
          and(
            eq(expenseRecordsTable.periodId, periodId),
            eq(expenseRecordsTable.residenceId, residenceId),
            eq(expenseRecordsTable.approvalStatus, "approved")
          )
        ),
    ]);

    const grossRevenue = parseFloat(revResult[0].total);
    const totalExpenses = parseFloat(expResult[0].total);
    const netDistributable = grossRevenue - totalExpenses;

    const totalSaleable = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(bedSpacesTable)
      .where(and(eq(bedSpacesTable.residenceId, residenceId), eq(bedSpacesTable.isSaleable, true)));
    const totalSaleableBeds = totalSaleable[0].count || 1;

    const ownerships = await db
      .select()
      .from(ownershipRecordsTable)
      .where(
        and(
          eq(ownershipRecordsTable.residenceId, residenceId),
          eq(ownershipRecordsTable.status, "active"),
          ...(investorId ? [eq(ownershipRecordsTable.investorId, investorId)] : [])
        )
      );

    const generated = [];
    for (const o of ownerships) {
      const sharePercent = o.bedSpacesOwned / totalSaleableBeds;
      const investorAmount = netDistributable * sharePercent;
      const inserted = await db
        .insert(investorStatementsTable)
        .values({
          investorId: o.investorId,
          residenceId,
          periodId,
          bedSpacesOwned: o.bedSpacesOwned,
          roomEquivalentOwned: (o.bedSpacesOwned / bedsPerRoom).toString(),
          ownershipSharePercent: sharePercent.toString(),
          occupancyRate: "0",
          grossRevenue: grossRevenue.toString(),
          totalDeductions: totalExpenses.toString(),
          netDistributable: netDistributable.toString(),
          investorAmount: investorAmount.toString(),
          status: "draft",
        })
        .returning();
      generated.push(fmtStatement(inserted[0]));
    }

    res.status(201).json(generated);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/statements/:id", async (req, res): Promise<void> => {
  const id = validateIntParam(req, res, "id");
  if (!id) return;
  try {
    const rows = await db
      .select(statementSelect)
      .from(investorStatementsTable)
      .leftJoin(investorsTable, eq(investorStatementsTable.investorId, investorsTable.id))
      .leftJoin(residencesTable, eq(investorStatementsTable.residenceId, residencesTable.id))
      .leftJoin(financialPeriodsTable, eq(investorStatementsTable.periodId, financialPeriodsTable.id))
      .where(eq(investorStatementsTable.id, id));
    if (!rows.length) {
      res.status(404).json({ error: "Not found" });
      return;
    }
    res.json(fmtStatement(rows[0]));
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/statements/:id", async (req, res): Promise<void> => {
  const id = validateIntParam(req, res, "id");
  if (!id) return;
  try {
    await db.delete(investorStatementsTable).where(eq(investorStatementsTable.id, id));
    res.status(204).send();
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/statements/:id", async (req, res): Promise<void> => {
  const id = validateIntParam(req, res, "id");
  if (!id) return;
  const body = validateBody(req, res, updateStatementSchema);
  if (!body) return;
  try {
    const updated = await db
      .update(investorStatementsTable)
      .set(body)
      .where(eq(investorStatementsTable.id, id))
      .returning();
    if (!updated.length) {
      res.status(404).json({ error: "Not found" });
      return;
    }
    res.json(fmtStatement(updated[0]));
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
