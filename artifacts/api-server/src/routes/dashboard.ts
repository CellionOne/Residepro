import { Router } from "express";
import { db } from "@workspace/db";
import {
  residencesTable,
  roomsTable,
  bedSpacesTable,
  investorsTable,
  ownershipRecordsTable,
  occupancySnapshotsTable,
  revenueRecordsTable,
  expenseRecordsTable,
  auditLogsTable,
  financialPeriodsTable,
} from "@workspace/db/schema";
import { eq, sql, and, desc } from "drizzle-orm";

const router = Router();

router.get("/dashboard/summary", async (req, res): Promise<void> => {
  try {
    const [
      residenceCount,
      roomCount,
      bedSpaceCount,
      investorCount,
      pendingExpenses,
    ] = await Promise.all([
      db.select({ count: sql<number>`count(*)::int` }).from(residencesTable),
      db.select({ count: sql<number>`count(*)::int` }).from(roomsTable),
      db.select({ count: sql<number>`count(*)::int` }).from(bedSpacesTable),
      db.select({ count: sql<number>`count(*)::int` }).from(investorsTable),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(expenseRecordsTable)
        .where(eq(expenseRecordsTable.approvalStatus, "pending")),
    ]);

    const occupiedResult = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(bedSpacesTable)
      .where(eq(bedSpacesTable.status, "occupied"));
    const totalBeds = bedSpaceCount[0].count;
    const occupied = occupiedResult[0].count;

    const ownershipSum = await db
      .select({
        totalBeds: sql<number>`coalesce(sum(bed_spaces_owned), 0)::int`,
      })
      .from(ownershipRecordsTable)
      .where(eq(ownershipRecordsTable.status, "active"));

    const totalSold = ownershipSum[0].totalBeds;

    const defaultBedsPerRoom = 6;
    const roomEqSold = totalSold / defaultBedsPerRoom;

    const latestPeriod = await db
      .select()
      .from(financialPeriodsTable)
      .orderBy(desc(financialPeriodsTable.createdAt))
      .limit(1);

    let grossRevenue = 0;
    let totalExpenses = 0;

    if (latestPeriod.length > 0) {
      const [rev, exp] = await Promise.all([
        db
          .select({ total: sql<string>`coalesce(sum(amount), 0)` })
          .from(revenueRecordsTable)
          .where(eq(revenueRecordsTable.periodId, latestPeriod[0].id)),
        db
          .select({ total: sql<string>`coalesce(sum(amount), 0)` })
          .from(expenseRecordsTable)
          .where(
            and(
              eq(expenseRecordsTable.periodId, latestPeriod[0].id),
              eq(expenseRecordsTable.approvalStatus, "approved")
            )
          ),
      ]);
      grossRevenue = parseFloat(rev[0].total);
      totalExpenses = parseFloat(exp[0].total);
    }

    res.json({
      totalResidences: residenceCount[0].count,
      totalRooms: roomCount[0].count,
      totalBedSpaces: totalBeds,
      occupiedBedSpaces: occupied,
      vacantBedSpaces: totalBeds - occupied,
      occupancyRate: totalBeds > 0 ? occupied / totalBeds : 0,
      totalInvestors: investorCount[0].count,
      totalBedSpacesSold: totalSold,
      totalRoomEquivalentSold: roomEqSold,
      currentPeriodGrossRevenue: grossRevenue,
      currentPeriodExpenses: totalExpenses,
      currentPeriodNetRevenue: grossRevenue - totalExpenses,
      pendingExpenseApprovals: pendingExpenses[0].count,
    });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/dashboard/occupancy-by-residence", async (req, res): Promise<void> => {
  try {
    const residences = await db.select().from(residencesTable);
    const result = await Promise.all(
      residences.map(async (r) => {
        const beds = await db
          .select({ count: sql<number>`count(*)::int` })
          .from(bedSpacesTable)
          .where(eq(bedSpacesTable.residenceId, r.id));
        const occupied = await db
          .select({ count: sql<number>`count(*)::int` })
          .from(bedSpacesTable)
          .where(
            and(
              eq(bedSpacesTable.residenceId, r.id),
              eq(bedSpacesTable.status, "occupied")
            )
          );
        const total = beds[0].count;
        const occ = occupied[0].count;
        return {
          residenceId: r.id,
          residenceName: r.name,
          totalBedSpaces: total,
          occupiedBedSpaces: occ,
          vacantBedSpaces: total - occ,
          occupancyRate: total > 0 ? occ / total : 0,
        };
      })
    );
    res.json(result);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/dashboard/revenue-by-residence", async (req, res): Promise<void> => {
  try {
    const residences = await db.select().from(residencesTable);
    const result = await Promise.all(
      residences.map(async (r) => {
        const [rev, exp] = await Promise.all([
          db
            .select({ total: sql<string>`coalesce(sum(amount), 0)` })
            .from(revenueRecordsTable)
            .where(eq(revenueRecordsTable.residenceId, r.id)),
          db
            .select({ total: sql<string>`coalesce(sum(amount), 0)` })
            .from(expenseRecordsTable)
            .where(
              and(
                eq(expenseRecordsTable.residenceId, r.id),
                eq(expenseRecordsTable.approvalStatus, "approved")
              )
            ),
        ]);
        const gross = parseFloat(rev[0].total);
        const expenses = parseFloat(exp[0].total);
        return {
          residenceId: r.id,
          residenceName: r.name,
          grossRevenue: gross,
          totalExpenses: expenses,
          netRevenue: gross - expenses,
        };
      })
    );
    res.json(result);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/dashboard/recent-activity", async (req, res): Promise<void> => {
  try {
    const logs = await db
      .select()
      .from(auditLogsTable)
      .orderBy(desc(auditLogsTable.createdAt))
      .limit(20);
    res.json(logs);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
