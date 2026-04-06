import { Router } from "express";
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
} from "@workspace/db/schema";
import { eq, and, sql } from "drizzle-orm";

const router = Router();

const fmtStatement = (r: any) => ({
  ...r,
  roomEquivalentOwned: r.roomEquivalentOwned ? parseFloat(r.roomEquivalentOwned) : 0,
  ownershipSharePercent: r.ownershipSharePercent ? parseFloat(r.ownershipSharePercent) : 0,
  occupancyRate: r.occupancyRate ? parseFloat(r.occupancyRate) : 0,
  grossRevenue: r.grossRevenue ? parseFloat(r.grossRevenue) : 0,
  totalDeductions: r.totalDeductions ? parseFloat(r.totalDeductions) : 0,
  netDistributable: r.netDistributable ? parseFloat(r.netDistributable) : 0,
  investorAmount: r.investorAmount ? parseFloat(r.investorAmount) : 0,
});

router.get("/statements", async (req, res): Promise<void> => {
  try {
    const { investorId, periodId, residenceId } = req.query;
    const conditions = [];
    if (investorId) conditions.push(eq(investorStatementsTable.investorId, parseInt(investorId as string)));
    if (periodId) conditions.push(eq(investorStatementsTable.periodId, parseInt(periodId as string)));
    if (residenceId) conditions.push(eq(investorStatementsTable.residenceId, parseInt(residenceId as string)));

    const rows = await db
      .select({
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
      })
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
  try {
    const { periodId, residenceId, investorId } = req.body;

    const period = await db
      .select()
      .from(financialPeriodsTable)
      .where(eq(financialPeriodsTable.id, periodId));
    if (!period.length) {
      res.status(404).json({ error: "Period not found" });
      return;
    }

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

    let ownerships = await db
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
          roomEquivalentOwned: (o.bedSpacesOwned / 6).toString(),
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
  try {
    const id = parseInt(req.params.id);
    const rows = await db
      .select({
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
      })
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

router.patch("/statements/:id", async (req, res): Promise<void> => {
  try {
    const id = parseInt(req.params.id);
    const updated = await db
      .update(investorStatementsTable)
      .set(req.body)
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
