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
  investorStatementsTable,
  importBatchesTable,
  auditLogsTable,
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
        bedsPerRoom: residencesTable.bedsPerRoom,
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
        roomEquivalentOwned: r.bedSpacesOwned / (r.bedsPerRoom ?? 6),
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
    if (query.periodId) conditions.push(sql`${revenueRecordsTable.periodId} = ${query.periodId}`);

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
    if (query.periodId) conditions.push(sql`${expenseRecordsTable.periodId} = ${query.periodId}`);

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
            .where(
              and(
                eq(occupancySnapshotsTable.residenceId, p.residenceId),
                eq(occupancySnapshotsTable.reportingPeriod, p.periodLabel),
              )
            ),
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

router.get("/reports/vacancy", async (req, res): Promise<void> => {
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
        isReserved: bedSpacesTable.isReserved,
        isUnderMaintenance: bedSpacesTable.isUnderMaintenance,
      })
      .from(bedSpacesTable)
      .leftJoin(residencesTable, eq(bedSpacesTable.residenceId, residencesTable.id))
      .leftJoin(roomsTable, eq(bedSpacesTable.roomId, roomsTable.id))
      .where(
        and(
          eq(bedSpacesTable.status, "vacant"),
          query.residenceId ? eq(bedSpacesTable.residenceId, query.residenceId) : undefined
        )
      );
    res.json(rows.map((r) => ({ ...r, roomNumber: r.roomNumber || "" })));
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/reports/room-equivalent", async (req, res): Promise<void> => {
  const query = validateQuery(req, res, residenceFilterSchema);
  if (!query) return;
  try {
    const rows = await db
      .select({
        investorId: ownershipRecordsTable.investorId,
        investorName: investorsTable.fullName,
        residenceName: residencesTable.name,
        bedSpacesOwned: ownershipRecordsTable.bedSpacesOwned,
        roomEquivalentOwned: sql<number>`(${ownershipRecordsTable.bedSpacesOwned}::float / COALESCE(${residencesTable.bedsPerRoom}, 6))`,
        ownershipSharePercent: sql<number>`(${ownershipRecordsTable.bedSpacesOwned}::float / NULLIF(${residencesTable.saleableBedSpaces}, 0))`,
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
      }))
    );
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/reports/investor-statement", async (req, res): Promise<void> => {
  const query = validateQuery(req, res, periodFilterSchema);
  if (!query) return;
  try {
    const conditions = [];
    if (query.residenceId) conditions.push(eq(investorStatementsTable.residenceId, query.residenceId));
    if (query.periodId) conditions.push(sql`${investorStatementsTable.periodId} = ${query.periodId}`);

    const rows = await db
      .select({
        investorName: investorsTable.fullName,
        residenceName: residencesTable.name,
        periodLabel: financialPeriodsTable.periodLabel,
        bedSpacesOwned: investorStatementsTable.bedSpacesOwned,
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
      .leftJoin(investorsTable, eq(investorStatementsTable.investorId, investorsTable.id))
      .leftJoin(residencesTable, eq(investorStatementsTable.residenceId, residencesTable.id))
      .leftJoin(financialPeriodsTable, eq(investorStatementsTable.periodId, financialPeriodsTable.id))
      .where(conditions.length ? and(...conditions) : undefined);

    res.json(
      rows.map((r) => ({
        ...r,
        investorName: r.investorName || "",
        residenceName: r.residenceName || "",
        periodLabel: r.periodLabel || "",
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

const importHistoryQuerySchema = z.object({
  importType: z.enum(["occupancy", "revenue", "expense"]).optional(),
});

router.get("/reports/import-history", async (req, res): Promise<void> => {
  const query = validateQuery(req, res, importHistoryQuerySchema);
  if (!query) return;
  try {
    const conditions = [];
    if (query.importType) conditions.push(eq(importBatchesTable.importType, query.importType));

    const rows = await db
      .select({
        id: importBatchesTable.id,
        importType: importBatchesTable.importType,
        fileName: importBatchesTable.fileName,
        totalRows: importBatchesTable.totalRows,
        successRows: importBatchesTable.successRows,
        errorRows: importBatchesTable.errorRows,
        status: importBatchesTable.status,
        createdAt: importBatchesTable.createdAt,
      })
      .from(importBatchesTable)
      .where(conditions.length ? and(...conditions) : undefined);

    res.json(rows);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

const auditActivityQuerySchema = z.object({
  entityType: z.string().optional(),
  limit: z.coerce.number().min(1).max(500).default(100),
});

router.get("/reports/audit-activity", async (req, res): Promise<void> => {
  const query = validateQuery(req, res, auditActivityQuerySchema);
  if (!query) return;
  try {
    const conditions = [];
    if (query.entityType) conditions.push(eq(auditLogsTable.entityType, query.entityType));

    const rows = await db
      .select({
        id: auditLogsTable.id,
        action: auditLogsTable.action,
        entityType: auditLogsTable.entityType,
        entityId: auditLogsTable.entityId,
        userId: auditLogsTable.userId,
        createdAt: auditLogsTable.createdAt,
      })
      .from(auditLogsTable)
      .where(conditions.length ? and(...conditions) : undefined)
      .orderBy(auditLogsTable.createdAt)
      .limit(query.limit);

    res.json(rows);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

const CSV_TEMPLATES: Record<string, { headers: string[]; example: string[] }> = {
  occupancy: {
    headers: ["residenceId", "roomId", "bedSpaceId", "reportingPeriod", "status", "occupantId", "recordedAt"],
    example: ["1", "10", "100", "2024/2025 Academic Year", "occupied", "STU-001", "2024-09-01"],
  },
  revenue: {
    headers: ["residenceId", "periodId", "category", "amount", "recordDate", "description"],
    example: ["1", "5", "rent", "15000.00", "2024-10-01", "October rent collection"],
  },
  expense: {
    headers: ["residenceId", "periodId", "category", "amount", "recordDate", "description"],
    example: ["1", "5", "maintenance", "2500.00", "2024-10-15", "Plumbing repair"],
  },
};

router.get("/templates/:type", (req, res): void => {
  const { type } = req.params;
  const template = CSV_TEMPLATES[type];
  if (!template) {
    res.status(404).json({ error: `No template found for type '${type}'. Valid types: ${Object.keys(CSV_TEMPLATES).join(", ")}` });
    return;
  }
  const csvLines = [template.headers.join(","), template.example.join(",")];
  res.setHeader("Content-Type", "text/csv");
  res.setHeader("Content-Disposition", `attachment; filename="${type}-template.csv"`);
  res.send(csvLines.join("\r\n") + "\r\n");
});

export default router;
