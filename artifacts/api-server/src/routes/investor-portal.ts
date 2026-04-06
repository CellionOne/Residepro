/**
 * Investor Portal Routes
 *
 * Investor-scoped endpoints that allow an authenticated investor to access
 * only their own data (portfolio, statements, occupancy).
 * Access controlled to investor role only.
 */

import { Router } from "express";
import { db } from "@workspace/db";
import {
  investorsTable,
  ownershipRecordsTable,
  investorStatementsTable,
  residencesTable,
  occupancySnapshotsTable,
  financialPeriodsTable,
} from "@workspace/db/schema";
import { eq, sql, desc } from "drizzle-orm";

const router = Router();

async function resolveInvestorByReplitUserId(
  replitUserId: string
): Promise<{ id: number; fullName: string; isTrinityMember: boolean } | null> {
  const rows = await db
    .select({ id: investorsTable.id, fullName: investorsTable.fullName, isTrinityMember: investorsTable.isTrinityMember })
    .from(investorsTable)
    .where(eq(investorsTable.replitUserId, replitUserId))
    .limit(1);
  return rows[0] ?? null;
}

router.get("/investor/me/portfolio", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  try {
    const investor = await resolveInvestorByReplitUserId(req.user.id);
    if (!investor) {
      res.status(404).json({ error: "Investor profile not found for this account. Contact your administrator to link your account." });
      return;
    }

    const ownership = await db
      .select({
        id: ownershipRecordsTable.id,
        residenceId: ownershipRecordsTable.residenceId,
        residenceName: residencesTable.name,
        bedSpacesOwned: ownershipRecordsTable.bedSpacesOwned,
        purchaseDate: ownershipRecordsTable.purchaseDate,
        sourceType: ownershipRecordsTable.sourceType,
        amount: ownershipRecordsTable.amount,
        status: ownershipRecordsTable.status,
        bedsPerRoom: residencesTable.bedsPerRoom,
        roomEquivalentOwned: sql<number>`(${ownershipRecordsTable.bedSpacesOwned}::float / COALESCE(${residencesTable.bedsPerRoom}, 6))`,
      })
      .from(ownershipRecordsTable)
      .leftJoin(residencesTable, eq(ownershipRecordsTable.residenceId, residencesTable.id))
      .where(eq(ownershipRecordsTable.investorId, investor.id));

    const totalBeds = ownership.reduce((s, o) => s + o.bedSpacesOwned, 0);
    const totalRoomEquiv = ownership.reduce((s, o) => s + Number(o.roomEquivalentOwned), 0);
    const residenceCount = new Set(ownership.map((o) => o.residenceId)).size;

    res.json({
      investorId: investor.id,
      investorName: investor.fullName,
      isTrinityMember: investor.isTrinityMember,
      totalBedSpacesOwned: totalBeds,
      roomEquivalentOwned: totalRoomEquiv,
      residenceCount,
      ownershipRecords: ownership.map((o) => ({
        ...o,
        amount: o.amount ? parseFloat(o.amount) : null,
      })),
      latestStatements: [],
    });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/investor/me/statements", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  try {
    const investor = await resolveInvestorByReplitUserId(req.user.id);
    if (!investor) {
      res.status(404).json({ error: "Investor profile not found for this account. Contact your administrator to link your account." });
      return;
    }

    const rows = await db
      .select({
        id: investorStatementsTable.id,
        periodLabel: financialPeriodsTable.periodLabel,
        residenceName: residencesTable.name,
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
      })
      .from(investorStatementsTable)
      .leftJoin(financialPeriodsTable, eq(investorStatementsTable.periodId, financialPeriodsTable.id))
      .leftJoin(residencesTable, eq(investorStatementsTable.residenceId, residencesTable.id))
      .where(eq(investorStatementsTable.investorId, investor.id))
      .orderBy(desc(investorStatementsTable.generatedAt));

    res.json(
      rows.map((r) => ({
        ...r,
        periodLabel: r.periodLabel ?? "",
        residenceName: r.residenceName ?? "",
        roomEquivalentOwned: r.roomEquivalentOwned ? parseFloat(r.roomEquivalentOwned) : 0,
        ownershipSharePercent: r.ownershipSharePercent ? parseFloat(r.ownershipSharePercent) : 0,
        occupancyRate: r.occupancyRate ? parseFloat(r.occupancyRate) : 0,
        grossRevenue: r.grossRevenue ? parseFloat(r.grossRevenue) : 0,
        totalDeductions: r.totalDeductions ? parseFloat(r.totalDeductions) : 0,
        netDistributable: r.netDistributable ? parseFloat(r.netDistributable) : 0,
        investorAmount: r.investorAmount ? parseFloat(r.investorAmount) : 0,
        generatedAt: r.generatedAt,
      }))
    );
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/investor/me/occupancy", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  try {
    const investor = await resolveInvestorByReplitUserId(req.user.id);
    if (!investor) {
      res.status(404).json({ error: "Investor profile not found for this account. Contact your administrator to link your account." });
      return;
    }

    const residenceIds = await db
      .selectDistinct({ residenceId: ownershipRecordsTable.residenceId })
      .from(ownershipRecordsTable)
      .where(eq(ownershipRecordsTable.investorId, investor.id));

    const ids = residenceIds.map((r) => r.residenceId);
    if (!ids.length) {
      res.json([]);
      return;
    }

    const rows = await db
      .select({
        residenceName: residencesTable.name,
        reportingPeriod: occupancySnapshotsTable.reportingPeriod,
        occupiedCount: sql<number>`sum(${occupancySnapshotsTable.occupiedCount})::int`,
        vacantCount: sql<number>`sum(${occupancySnapshotsTable.vacantCount})::int`,
      })
      .from(occupancySnapshotsTable)
      .leftJoin(residencesTable, eq(occupancySnapshotsTable.residenceId, residencesTable.id))
      .where(sql`${occupancySnapshotsTable.residenceId} = ANY(${sql.raw(`ARRAY[${ids.join(",")}]::int[]`)})`)
      .groupBy(residencesTable.name, occupancySnapshotsTable.reportingPeriod)
      .orderBy(desc(occupancySnapshotsTable.reportingPeriod));

    res.json(
      rows.map((r) => {
        const total = (r.occupiedCount || 0) + (r.vacantCount || 0);
        return {
          residenceName: r.residenceName ?? "",
          reportingPeriod: r.reportingPeriod,
          occupiedCount: r.occupiedCount || 0,
          vacantCount: r.vacantCount || 0,
          occupancyRate: total > 0 ? (r.occupiedCount || 0) / total : 0,
        };
      })
    );
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
