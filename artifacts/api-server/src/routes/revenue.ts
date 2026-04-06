import { Router } from "express";
import { db } from "@workspace/db";
import {
  revenueRecordsTable,
  residencesTable,
  importBatchesTable,
} from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";

const router = Router();

const fmt = (r: any) => ({ ...r, amount: r.amount ? parseFloat(r.amount) : 0 });

router.get("/revenue", async (req, res): Promise<void> => {
  try {
    const { residenceId, periodId, status } = req.query;
    const conditions = [];
    if (residenceId) conditions.push(eq(revenueRecordsTable.residenceId, parseInt(residenceId as string)));
    if (periodId) conditions.push(eq(revenueRecordsTable.periodId as any, parseInt(periodId as string)));
    if (status) conditions.push(eq(revenueRecordsTable.status, status as string));

    const rows = await db
      .select({
        id: revenueRecordsTable.id,
        residenceId: revenueRecordsTable.residenceId,
        residenceName: residencesTable.name,
        periodId: revenueRecordsTable.periodId,
        category: revenueRecordsTable.category,
        amount: revenueRecordsTable.amount,
        sourceType: revenueRecordsTable.sourceType,
        description: revenueRecordsTable.description,
        status: revenueRecordsTable.status,
        recordDate: revenueRecordsTable.recordDate,
        attachmentUrl: revenueRecordsTable.attachmentUrl,
        notes: revenueRecordsTable.notes,
        createdAt: revenueRecordsTable.createdAt,
        updatedAt: revenueRecordsTable.updatedAt,
      })
      .from(revenueRecordsTable)
      .leftJoin(residencesTable, eq(revenueRecordsTable.residenceId, residencesTable.id))
      .where(conditions.length ? and(...conditions) : undefined);

    res.json(rows.map(fmt));
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/revenue", async (req, res): Promise<void> => {
  try {
    const inserted = await db
      .insert(revenueRecordsTable)
      .values(req.body)
      .returning();
    res.status(201).json(fmt(inserted[0]));
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/revenue/:id", async (req, res): Promise<void> => {
  try {
    const id = parseInt(req.params.id);
    const updated = await db
      .update(revenueRecordsTable)
      .set({ ...req.body, updatedAt: new Date() })
      .where(eq(revenueRecordsTable.id, id))
      .returning();
    if (!updated.length) {
      res.status(404).json({ error: "Not found" });
      return;
    }
    res.json(fmt(updated[0]));
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/revenue/:id", async (req, res): Promise<void> => {
  try {
    const id = parseInt(req.params.id);
    await db.delete(revenueRecordsTable).where(eq(revenueRecordsTable.id, id));
    res.status(204).send();
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/revenue/import", async (req, res): Promise<void> => {
  try {
    const { residenceId, periodId, csvData, fileName } = req.body;
    const lines = (csvData as string).split("\n").filter((l) => l.trim());
    const batch = await db
      .insert(importBatchesTable)
      .values({
        importType: "revenue",
        fileName: fileName || "revenue.csv",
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
        const category = vals[headers.indexOf("category")]?.trim() || "rental";
        const amount = parseFloat(vals[headers.indexOf("amount")]?.trim() || "0");
        const recordDate = vals[headers.indexOf("date")]?.trim() || new Date().toISOString().split("T")[0];
        await db.insert(revenueRecordsTable).values({
          residenceId: parseInt(residenceId),
          periodId: periodId ? parseInt(periodId) : null,
          category,
          amount: amount.toString(),
          sourceType: "csv",
          status: "confirmed",
          recordDate,
        });
        success++;
      } catch {
        errors++;
        errorMessages.push(`Row ${i}: failed`);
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

export default router;
