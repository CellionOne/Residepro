import { Router } from "express";
import { z } from "zod/v4";
import { db } from "@workspace/db";
import {
  residencesTable,
  bedSpacesTable,
  roomsTable,
  occupancySnapshotsTable,
  ownershipRecordsTable,
  investorsTable,
  revenueRecordsTable,
  expenseRecordsTable,
  financialPeriodsTable,
} from "@workspace/db/schema";
import { eq, and, sql } from "drizzle-orm";
import { validateQuery } from "../lib/validate";

const router = Router();

const residenceFilterSchema = z.object({
  residenceId: z.coerce.number().optional(),
});

const periodFilterSchema = z.object({
  residenceId: z.coerce.number().optional(),
  periodId: z.coerce.number().optional(),
});

const occupancyFilterSchema = z.object({
  residenceId: z.coerce.number().optional(),
  period: z.string().optional(),
});

router.get("/reports/residence-summary", async (req, res): Promise<void> => {
  const query = validateQuery(req, res, residenceFilterSchema);
  if (!query) return;
  try {
    const rows = await db
      .select({
        residenceId: residencesTable.id,
        name: residencesTable.name,
        code: residencesTable.code,
        totalRooms: residencesTable.totalRooms,
        totalBedSpaces: residencesTable.totalBedSpaces,
        bedsPerRoom: residencesTable.bedsPerRoom,
        saleableBedSpaces: residencesTable.saleableBedSpaces,
        status: residencesTable.status,
      })
      .from(residencesTable)
      .where(query.residenceId ? eq(residencesTable.id, query.residenceId) : undefined);
    res.json(rows);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/reports/bed-space-inventory", async (req, res): Promise<void> => {
  const query = validateQuery(req, res, residenceFilterSchema);
  if (!query) return;
  try {
    const rows = await db
      .select({
        bedSpaceId: bedSpacesTable.id,
        residenceName: residencesTable.name,
        roomNumber: roomsTable.roomNumber,
        displayLabel: bedSpacesTable.displayLabel,
        status: bedSpacesTable.status,
        isSaleable: bedSpacesTable.isSaleable,
        isReserved: bedSpacesTable.isReserved,
        isUnderMaintenance: bedSpacesTable.isUnderMaintenance,
      })
      .from(bedSpacesTable)
      .leftJoin(residencesTable, eq(bedSpacesTable.residenceId, residencesTable.id))
      .leftJoin(roomsTable, eq(bedSpacesTable.roomId, roomsTable.id))
      .where(query.residenceId ? eq(bedSpacesTable.residenceId, query.residenceId) : undefined);
    res.json(rows.map((r) => ({ ...r, roomNumber: r.roomNumber || "" })));
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/reports/occupancy", async (req, res): Promise<void> => {
  const query = validateQuery(req, res, occupancyFilterSchema);
  if (!query) return;
  try {
    const conditions = [];
    if (query.residenceId) conditions.push(eq(occupancySnapshotsTable.residenceId, query.residenceId));
    if (query.period) conditions.push(eq(occupancySnapshotsTable.reportingPeriod, query.period));

    const raw = await db
      .select({
        residenceName: residencesTable.name,
        reportingPeriod: occupancySnapshotsTable.reportingPeriod,
        occupiedCount: sql<number>`sum(${occupancySnapshotsTable.occupiedCount})::int`,
        vacantCount: sql<number>`sum(${occupancySnapshotsTable.vacantCount})::int`,
      })
      .from(occupancySnapshotsTable)
      .leftJoin(residencesTable, eq(occupancySnapshotsTable.residenceId, residencesTable.id))
      .where(conditions.length ? and(...conditions) : undefined)
      .groupBy(residencesTable.name, occupancySnapshotsTable.reportingPeriod);

    res.json(
      raw.map((r) => {
        const total = (r.occupiedCount || 0) + (r.vacantCount || 0);
        return {
          residenceName: r.residenceName || "",
          reportingPeriod: r.reportingPeriod,
          totalBedSpaces: total,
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

router.get("/reports/investor-ownership", async (req, res): Promise<void> => {
  const query = validateQuery(req, res, residenceFilterSchema);
  if (!query) return;
  try {
    const rows = await db
      .select({
        investorId: ownershipRecordsTable.investorId,
        investorName: investorsTable.fullName,
        residenceName: residencesTable.name,
        bedSpacesOwned: ownershipRecordsTable.bedSpacesOwned,
        purchaseDate: ownershipRecordsTable.purchaseDate,
        sourceType: ownershipRecordsTable.sourceType,
        status: ownershipRecordsTable.status,
      })
      .from(ownershipRecordsTable)
      .leftJoin(investorsTable, eq(ownershipRecordsTable.investorId, investorsTable.id))
      .leftJoin(residencesTable, eq(ownershipRecordsTable.residenceId, residencesTable.id))
      .where(query.residenceId ? eq(ownershipRecordsTable.residenceId, query.residenceId) : undefined);

    res.json(
      rows.map((r) => ({
        ...r,
        investorName: r.investorName || "",
        residenceName: r.residenceName || "",
        roomEquivalentOwned: r.bedSpacesOwned / 6,
      }))
    );
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/reports/revenue", async (req, res): Promise<void> => {
  const query = validateQuery(req, res, periodFilterSchema);
  if (!query) return;
  try {
    const conditions = [];
    if (query.residenceId) conditions.push(eq(revenueRecordsTable.residenceId, query.residenceId));
    if (query.periodId) conditions.push(eq(revenueRecordsTable.periodId as Parameters<typeof eq>[0], query.periodId));

    const rows = await db
      .select({
        residenceName: residencesTable.name,
        periodLabel: financialPeriodsTable.periodLabel,
        category: revenueRecordsTable.category,
        amount: revenueRecordsTable.amount,
        sourceType: revenueRecordsTable.sourceType,
        status: revenueRecordsTable.status,
        recordDate: revenueRecordsTable.recordDate,
      })
      .from(revenueRecordsTable)
      .leftJoin(residencesTable, eq(revenueRecordsTable.residenceId, residencesTable.id))
      .leftJoin(financialPeriodsTable, eq(revenueRecordsTable.periodId, financialPeriodsTable.id))
      .where(conditions.length ? and(...conditions) : undefined);

    res.json(
      rows.map((r) => ({
        ...r,
        residenceName: r.residenceName || "",
        periodLabel: r.periodLabel || "",
        amount: r.amount ? parseFloat(r.amount) : 0,
      }))
    );
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/reports/expense", async (req, res): Promise<void> => {
  const query = validateQuery(req, res, periodFilterSchema);
  if (!query) return;
  try {
    const conditions = [];
    if (query.residenceId) conditions.push(eq(expenseRecordsTable.residenceId, query.residenceId));
    if (query.periodId) conditions.push(eq(expenseRecordsTable.periodId as Parameters<typeof eq>[0], query.periodId));

    const rows = await db
      .select({
        residenceName: residencesTable.name,
        periodLabel: financialPeriodsTable.periodLabel,
        category: expenseRecordsTable.category,
        amount: expenseRecordsTable.amount,
        approvalStatus: expenseRecordsTable.approvalStatus,
        recordDate: expenseRecordsTable.recordDate,
      })
      .from(expenseRecordsTable)
      .leftJoin(residencesTable, eq(expenseRecordsTable.residenceId, residencesTable.id))
      .leftJoin(financialPeriodsTable, eq(expenseRecordsTable.periodId, financialPeriodsTable.id))
      .where(conditions.length ? and(...conditions) : undefined);

    res.json(
      rows.map((r) => ({
        ...r,
        residenceName: r.residenceName || "",
        periodLabel: r.periodLabel || "",
        amount: r.amount ? parseFloat(r.amount) : 0,
      }))
    );
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/reports/net-performance", async (req, res): Promise<void> => {
  const query = validateQuery(req, res, periodFilterSchema);
  if (!query) return;
  try {
    let whereClause;
    if (query.residenceId && query.periodId) {
      whereClause = and(
        eq(financialPeriodsTable.residenceId, query.residenceId),
        eq(financialPeriodsTable.id, query.periodId)
      );
    } else if (query.residenceId) {
      whereClause = eq(financialPeriodsTable.residenceId, query.residenceId);
    } else if (query.periodId) {
      whereClause = eq(financialPeriodsTable.id, query.periodId);
    }

    const periods = await db
      .select({
        id: financialPeriodsTable.id,
        residenceId: financialPeriodsTable.residenceId,
        residenceName: residencesTable.name,
        periodLabel: financialPeriodsTable.periodLabel,
      })
      .from(financialPeriodsTable)
      .leftJoin(residencesTable, eq(financialPeriodsTable.residenceId, residencesTable.id))
      .where(whereClause);

    const result = await Promise.all(
      periods.map(async (p) => {
        const [rev, exp, occ, beds] = await Promise.all([
          db
            .select({ total: sql<string>`coalesce(sum(amount), 0)` })
            .from(revenueRecordsTable)
            .where(eq(revenueRecordsTable.periodId, p.id)),
          db
            .select({ total: sql<string>`coalesce(sum(amount), 0)` })
            .from(expenseRecordsTable)
            .where(and(eq(expenseRecordsTable.periodId, p.id), eq(expenseRecordsTable.approvalStatus, "approved"))),
          db
            .select({
              occupied: sql<number>`coalesce(sum(occupied_count), 0)::int`,
              vacant: sql<number>`coalesce(sum(vacant_count), 0)::int`,
            })
            .from(occupancySnapshotsTable)
            .where(eq(occupancySnapshotsTable.residenceId, p.residenceId)),
          db
            .select({ count: sql<number>`count(*)::int` })
            .from(bedSpacesTable)
            .where(eq(bedSpacesTable.residenceId, p.residenceId)),
        ]);
        const gross = parseFloat(rev[0].total);
        const expenses = parseFloat(exp[0].total);
        const net = gross - expenses;
        const bedsCount = beds[0].count || 1;
        const totalOcc = (occ[0].occupied || 0) + (occ[0].vacant || 0);
        const occRate = totalOcc > 0 ? (occ[0].occupied || 0) / totalOcc : 0;
        return {
          residenceName: p.residenceName || "",
          periodLabel: p.periodLabel,
          grossRevenue: gross,
          totalExpenses: expenses,
          netRevenue: net,
          occupancyRate: occRate,
          revenuePerBedSpace: net / bedsCount,
        };
      })
    );

    res.json(result);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
