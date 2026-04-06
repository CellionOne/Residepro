import { Router } from "express";
import { z } from "zod/v4";
import { db } from "@workspace/db";
import {
  occupancySnapshotsTable,
  importBatchesTable,
  residencesTable,
  insertOccupancySnapshotSchema,
} from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";
import { validateBody, validateIntParam, validateQuery } from "../lib/validate";

const router = Router();

const updateOccupancySchema = insertOccupancySnapshotSchema.partial();

const occupancyQuerySchema = z.object({
  residenceId: z.coerce.number().optional(),
  period: z.string().optional(),
});

const importSchema = z.object({
  residenceId: z.number(),
  reportingPeriod: z.string().optional(),
  csvData: z.string().min(1),
  fileName: z.string().optional(),
});

router.get("/occupancy", async (req, res): Promise<void> => {
  const query = validateQuery(req, res, occupancyQuerySchema);
  if (!query) return;
  try {
    const conditions = [];
    if (query.residenceId) conditions.push(eq(occupancySnapshotsTable.residenceId, query.residenceId));
    if (query.period) conditions.push(eq(occupancySnapshotsTable.reportingPeriod, query.period));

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

router.get("/occupancy/:id", async (req, res): Promise<void> => {
  const id = validateIntParam(req, res, "id");
  if (!id) return;
  try {
    const row = await db.select().from(occupancySnapshotsTable).where(eq(occupancySnapshotsTable.id, id)).limit(1);
    if (!row.length) { res.status(404).json({ error: "Not found" }); return; }
    res.json(row[0]);
  } catch (err) { req.log.error(err); res.status(500).json({ error: "Internal server error" }); }
});

router.post("/occupancy", async (req, res): Promise<void> => {
  const body = validateBody(req, res, insertOccupancySnapshotSchema);
  if (!body) return;
  try {
    const inserted = await db.insert(occupancySnapshotsTable).values(body).returning();
    res.status(201).json(inserted[0]);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/occupancy/:id", async (req, res): Promise<void> => {
  const id = validateIntParam(req, res, "id");
  if (!id) return;
  const body = validateBody(req, res, updateOccupancySchema);
  if (!body) return;
  try {
    const updated = await db
      .update(occupancySnapshotsTable)
      .set(body)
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

router.delete("/occupancy/:id", async (req, res): Promise<void> => {
  const id = validateIntParam(req, res, "id");
  if (!id) return;
  try {
    const deleted = await db.delete(occupancySnapshotsTable).where(eq(occupancySnapshotsTable.id, id)).returning();
    if (!deleted.length) { res.status(404).json({ error: "Not found" }); return; }
    res.status(204).end();
  } catch (err) { req.log.error(err); res.status(500).json({ error: "Internal server error" }); }
});

router.post("/occupancy/validate", async (req, res): Promise<void> => {
  const body = validateBody(req, res, importSchema);
  if (!body) return;
  try {
    const lines = body.csvData.split("\n").filter((l) => l.trim());
    if (lines.length < 2) {
      res.status(400).json({ error: "CSV must have at least one data row" });
      return;
    }
    const headers = lines[0].split(",").map((h) => h.trim().toLowerCase());
    const preview: { row: number; period: string; occupied: number; vacant: number; status: "ok" | "error"; message?: string }[] = [];
    let errorCount = 0;
    for (let i = 1; i < Math.min(lines.length, 51); i++) {
      const vals = lines[i].split(",");
      const period = body.reportingPeriod || vals[headers.indexOf("reportingperiod")] || vals[headers.indexOf("period")]?.trim() || "";
      const occupied = parseInt(vals[headers.indexOf("occupied")] || vals[headers.indexOf("occupiedcount")] || "0");
      const vacant = parseInt(vals[headers.indexOf("vacant")] || vals[headers.indexOf("vacantcount")] || "0");
      const hasError = !period || (isNaN(occupied) && isNaN(vacant));
      if (hasError) errorCount++;
      preview.push({ row: i, period, occupied: isNaN(occupied) ? 0 : occupied, vacant: isNaN(vacant) ? 0 : vacant, status: hasError ? "error" : "ok", message: hasError ? "Missing period or counts" : undefined });
    }
    res.json({ totalRows: lines.length - 1, previewRows: preview.length, errorCount, preview });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/occupancy/import", async (req, res): Promise<void> => {
  const body = validateBody(req, res, importSchema);
  if (!body) return;
  try {
    const lines = body.csvData.split("\n").filter((l) => l.trim());
    const batch = await db
      .insert(importBatchesTable)
      .values({
        importType: "occupancy",
        fileName: body.fileName || "upload.csv",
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
        const period = body.reportingPeriod || vals[headers.indexOf("period")]?.trim();
        const occupied = parseInt(vals[headers.indexOf("occupied")] || "0");
        const vacant = parseInt(vals[headers.indexOf("vacant")] || "0");
        await db.insert(occupancySnapshotsTable).values({
          residenceId: body.residenceId,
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

    res.json({ batchId, totalRows: lines.length - 1, successRows: success, errorRows: errors, errors: errorMessages });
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
