import { Router } from "express";
import { db } from "@workspace/db";
import {
  financialPeriodsTable,
  residencesTable,
  revenueRecordsTable,
  expenseRecordsTable,
  occupancySnapshotsTable,
  bedSpacesTable,
} from "@workspace/db/schema";
import { eq, and, sql } from "drizzle-orm";

const router = Router();

router.get("/periods", async (req, res): Promise<void> => {
  try {
    const { residenceId } = req.query;
    const rows = await db
      .select({
        id: financialPeriodsTable.id,
        residenceId: financialPeriodsTable.residenceId,
        residenceName: residencesTable.name,
        periodLabel: financialPeriodsTable.periodLabel,
        startDate: financialPeriodsTable.startDate,
        endDate: financialPeriodsTable.endDate,
        status: financialPeriodsTable.status,
        notes: financialPeriodsTable.notes,
        createdAt: financialPeriodsTable.createdAt,
      })
      .from(financialPeriodsTable)
      .leftJoin(residencesTable, eq(financialPeriodsTable.residenceId, residencesTable.id))
      .where(
        residenceId
          ? eq(financialPeriodsTable.residenceId, parseInt(residenceId as string))
          : undefined
      );
    res.json(rows);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/periods", async (req, res): Promise<void> => {
  try {
    const inserted = await db
      .insert(financialPeriodsTable)
      .values(req.body)
      .returning();
    res.status(201).json(inserted[0]);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/periods/:id", async (req, res): Promise<void> => {
  try {
    const id = parseInt(req.params.id);
    const rows = await db
      .select({
        id: financialPeriodsTable.id,
        residenceId: financialPeriodsTable.residenceId,
        residenceName: residencesTable.name,
        periodLabel: financialPeriodsTable.periodLabel,
        startDate: financialPeriodsTable.startDate,
        endDate: financialPeriodsTable.endDate,
        status: financialPeriodsTable.status,
        notes: financialPeriodsTable.notes,
        createdAt: financialPeriodsTable.createdAt,
      })
      .from(financialPeriodsTable)
      .leftJoin(residencesTable, eq(financialPeriodsTable.residenceId, residencesTable.id))
      .where(eq(financialPeriodsTable.id, id));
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

router.patch("/periods/:id", async (req, res): Promise<void> => {
  try {
    const id = parseInt(req.params.id);
    const updated = await db
      .update(financialPeriodsTable)
      .set(req.body)
      .where(eq(financialPeriodsTable.id, id))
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

router.get("/periods/:id/summary", async (req, res): Promise<void> => {
  try {
    const id = parseInt(req.params.id);
    const period = await db
      .select({
        id: financialPeriodsTable.id,
        residenceId: financialPeriodsTable.residenceId,
        residenceName: residencesTable.name,
        periodLabel: financialPeriodsTable.periodLabel,
      })
      .from(financialPeriodsTable)
      .leftJoin(residencesTable, eq(financialPeriodsTable.residenceId, residencesTable.id))
      .where(eq(financialPeriodsTable.id, id));
    if (!period.length) {
      res.status(404).json({ error: "Not found" });
      return;
    }
    const p = period[0];

    const [revResult, expResult] = await Promise.all([
      db
        .select({ total: sql<string>`coalesce(sum(amount), 0)` })
        .from(revenueRecordsTable)
        .where(eq(revenueRecordsTable.periodId, id)),
      db
        .select({ total: sql<string>`coalesce(sum(amount), 0)` })
        .from(expenseRecordsTable)
        .where(
          and(
            eq(expenseRecordsTable.periodId, id),
            eq(expenseRecordsTable.approvalStatus, "approved")
          )
        ),
    ]);

    const grossRevenue = parseFloat(revResult[0].total);
    const totalExpenses = parseFloat(expResult[0].total);
    const netRevenue = grossRevenue - totalExpenses;

    const occResult = await db
      .select({
        occupied: sql<number>`coalesce(sum(occupied_count), 0)::int`,
        vacant: sql<number>`coalesce(sum(vacant_count), 0)::int`,
      })
      .from(occupancySnapshotsTable)
      .where(eq(occupancySnapshotsTable.residenceId, p.residenceId));

    const occupied = occResult[0].occupied;
    const total = occupied + occResult[0].vacant;
    const occupancyRate = total > 0 ? occupied / total : 0;

    const totalBedSpaces = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(bedSpacesTable)
      .where(eq(bedSpacesTable.residenceId, p.residenceId));
    const beds = totalBedSpaces[0].count || 1;

    res.json({
      periodId: id,
      periodLabel: p.periodLabel,
      residenceId: p.residenceId,
      residenceName: p.residenceName || "",
      totalBedSpaces: beds,
      occupiedBedSpaces: occupied,
      occupancyRate,
      grossRevenue,
      totalApprovedExpenses: totalExpenses,
      netRevenue,
      revenuePerBedSpace: beds > 0 ? netRevenue / beds : 0,
      revenuePerRoomEquivalent: beds > 0 ? (netRevenue / beds) * 6 : 0,
    });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
