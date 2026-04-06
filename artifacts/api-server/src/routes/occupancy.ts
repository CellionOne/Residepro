import { Router } from "express";
import { db } from "@workspace/db";
import {
  occupancySnapshotsTable,
  importBatchesTable,
  residencesTable,
} from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";

const router = Router();

router.get("/occupancy", async (req, res): Promise<void> => {
  try {
    const { residenceId, period } = req.query;
    const conditions = [];
    if (residenceId) conditions.push(eq(occupancySnapshotsTable.residenceId, parseInt(residenceId as string)));
    if (period) conditions.push(eq(occupancySnapshotsTable.reportingPeriod, period as string));

    const rows = await db
      .select({
        id: occupancySnapshotsTable.id,
        residenceId: occupancySnapshotsTable.residenceId,
        residenceName: residencesTable.name,
        roomId: occupancySnapshotsTable.roomId,
        bedSpaceId: occupancySnapshotsTable.bedSpaceId,
        reportingPeriod: occupancySnapshotsTable.reportingPeriod,
        occupiedFlag: occupancySnapshotsTable.occupiedFlag,
        occupiedCount: occupancySnapshotsTable.occupiedCount,
        vacantCount: occupancySnapshotsTable.vacantCount,
        sourceType: occupancySnapshotsTable.sourceType,
        importBatchId: occupancySnapshotsTable.importBatchId,
        notes: occupancySnapshotsTable.notes,
        createdAt: occupancySnapshotsTable.createdAt,
      })
      .from(occupancySnapshotsTable)
      .leftJoin(residencesTable, eq(occupancySnapshotsTable.residenceId, residencesTable.id))
      .where(conditions.length ? and(...conditions) : undefined);

    res.json(rows);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/occupancy", async (req, res): Promise<void> => {
  try {
    const inserted = await db
      .insert(occupancySnapshotsTable)
      .values(req.body)
      .returning();
    res.status(201).json(inserted[0]);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/occupancy/:id", async (req, res): Promise<void> => {
  try {
    const id = parseInt(req.params.id);
    const updated = await db
      .update(occupancySnapshotsTable)
      .set(req.body)
      .where(eq(occupancySnapshotsTable.id, id))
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

router.post("/occupancy/import", async (req, res): Promise<void> => {
  try {
    const { residenceId, periodId, reportingPeriod, csvData, fileName } = req.body;
    const lines = (csvData as string).split("\n").filter((l) => l.trim());
    const batch = await db
      .insert(importBatchesTable)
      .values({
        importType: "occupancy",
        fileName: fileName || "upload.csv",
        totalRows: lines.length - 1,
        successRows: 0,
        errorRows: 0,
        status: "processing",
      })
      .returning();
    const batchId = batch[0].id;

    let success = 0;
    let errors = 0;
    const errorMessages: string[] = [];

    const headers = lines[0].split(",").map((h) => h.trim().toLowerCase());
    for (let i = 1; i < lines.length; i++) {
      const vals = lines[i].split(",");
      try {
        const period = reportingPeriod || vals[headers.indexOf("period")]?.trim();
        const occupied = parseInt(vals[headers.indexOf("occupied")] || "0");
        const vacant = parseInt(vals[headers.indexOf("vacant")] || "0");
        await db.insert(occupancySnapshotsTable).values({
          residenceId: parseInt(residenceId),
          reportingPeriod: period || "unknown",
          occupiedFlag: occupied > 0,
          occupiedCount: occupied,
          vacantCount: vacant,
          sourceType: "csv",
          importBatchId: batchId,
        });
        success++;
      } catch {
        errors++;
        errorMessages.push(`Row ${i}: failed to parse`);
      }
    }

    await db
      .update(importBatchesTable)
      .set({ successRows: success, errorRows: errors, status: "completed" })
      .where(eq(importBatchesTable.id, batchId));

    res.json({
      batchId,
      totalRows: lines.length - 1,
      successRows: success,
      errorRows: errors,
      errors: errorMessages,
    });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/occupancy/import-batches", async (req, res): Promise<void> => {
  try {
    const rows = await db.select().from(importBatchesTable);
    res.json(rows);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
