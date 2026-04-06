import { Router } from "express";
import { z } from "zod/v4";
import { db } from "@workspace/db";
import {
  expenseRecordsTable,
  residencesTable,
  importBatchesTable,
  insertExpenseRecordSchema,
} from "@workspace/db/schema";
import { eq, and, sql } from "drizzle-orm";
import { validateBody, validateIntParam, validateQuery } from "../lib/validate";
import { getAuth } from "@clerk/express";

const router = Router();

const fmt = (r: Record<string, unknown>) => ({ ...r, amount: r.amount ? parseFloat(r.amount as string) : 0 });

const expenseQuerySchema = z.object({
  residenceId: z.coerce.number().optional(),
  periodId: z.coerce.number().optional(),
  approvalStatus: z.string().optional(),
});

const approveSchema = z.object({
  notes: z.string().optional(),
});

const importSchema = z.object({
  residenceId: z.number(),
  periodId: z.number().nullable().optional(),
  csvData: z.string().min(1),
  fileName: z.string().optional(),
});

const updateExpenseSchema = insertExpenseRecordSchema.partial();

router.get("/expenses", async (req, res): Promise<void> => {
  const query = validateQuery(req, res, expenseQuerySchema);
  if (!query) return;
  try {
    const conditions = [];
    if (query.residenceId) conditions.push(eq(expenseRecordsTable.residenceId, query.residenceId));
    if (query.periodId) conditions.push(sql`${expenseRecordsTable.periodId} = ${query.periodId}`);
    if (query.approvalStatus) conditions.push(eq(expenseRecordsTable.approvalStatus, query.approvalStatus));

    const rows = await db
      .select({
        id: expenseRecordsTable.id,
        residenceId: expenseRecordsTable.residenceId,
        residenceName: residencesTable.name,
        periodId: expenseRecordsTable.periodId,
        category: expenseRecordsTable.category,
        amount: expenseRecordsTable.amount,
        approvalStatus: expenseRecordsTable.approvalStatus,
        description: expenseRecordsTable.description,
        recordDate: expenseRecordsTable.recordDate,
        attachmentUrl: expenseRecordsTable.attachmentUrl,
        approvedBy: expenseRecordsTable.approvedBy,
        approvedAt: expenseRecordsTable.approvedAt,
        notes: expenseRecordsTable.notes,
        createdAt: expenseRecordsTable.createdAt,
        updatedAt: expenseRecordsTable.updatedAt,
      })
      .from(expenseRecordsTable)
      .leftJoin(residencesTable, eq(expenseRecordsTable.residenceId, residencesTable.id))
      .where(conditions.length ? and(...conditions) : undefined);

    res.json(rows.map(fmt));
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/expenses/:id", async (req, res): Promise<void> => {
  const id = validateIntParam(req, res, "id");
  if (!id) return;
  try {
    const row = await db.select().from(expenseRecordsTable).where(eq(expenseRecordsTable.id, id)).limit(1);
    if (!row.length) { res.status(404).json({ error: "Not found" }); return; }
    res.json(row[0]);
  } catch (err) { req.log.error(err); res.status(500).json({ error: "Internal server error" }); }
});

router.post("/expenses", async (req, res): Promise<void> => {
  const body = validateBody(req, res, insertExpenseRecordSchema);
  if (!body) return;
  try {
    const inserted = await db
      .insert(expenseRecordsTable)
      .values({ ...body, approvalStatus: "pending" })
      .returning();
    res.status(201).json(fmt(inserted[0]));
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/expenses/:id", async (req, res): Promise<void> => {
  const id = validateIntParam(req, res, "id");
  if (!id) return;
  const body = validateBody(req, res, updateExpenseSchema);
  if (!body) return;
  try {
    const updated = await db
      .update(expenseRecordsTable)
      .set({ ...body, updatedAt: new Date() })
      .where(eq(expenseRecordsTable.id, id))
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

router.delete("/expenses/:id", async (req, res): Promise<void> => {
  const id = validateIntParam(req, res, "id");
  if (!id) return;
  try {
    await db.delete(expenseRecordsTable).where(eq(expenseRecordsTable.id, id));
    res.status(204).send();
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/expenses/:id/approve", async (req, res): Promise<void> => {
  const id = validateIntParam(req, res, "id");
  if (!id) return;
  const body = validateBody(req, res, approveSchema);
  if (!body) return;
  const { userId } = getAuth(req);
  const approvedBy = userId ?? "system";
  try {
    const updated = await db
      .update(expenseRecordsTable)
      .set({
        approvalStatus: "approved",
        approvedBy,
        approvedAt: new Date().toISOString(),
        notes: body.notes,
        updatedAt: new Date(),
      })
      .where(eq(expenseRecordsTable.id, id))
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

router.post("/expenses/validate", async (req, res): Promise<void> => {
  const body = validateBody(req, res, importSchema);
  if (!body) return;
  try {
    const lines = body.csvData.split("\n").filter((l) => l.trim());
    if (lines.length < 2) {
      res.status(400).json({ error: "CSV must have at least one data row" });
      return;
    }
    const headers = lines[0].split(",").map((h) => h.trim().toLowerCase());
    const preview: { row: number; category: string; amount: number; recordDate: string; status: "ok" | "error"; message?: string }[] = [];
    let errorCount = 0;
    for (let i = 1; i < Math.min(lines.length, 51); i++) {
      const vals = lines[i].split(",");
      const category = vals[headers.indexOf("category")]?.trim() || "";
      const amount = parseFloat(vals[headers.indexOf("amount")]?.trim() || "");
      const recordDate = vals[headers.indexOf("recorddate")]?.trim() || vals[headers.indexOf("date")]?.trim() || "";
      const hasError = !category || isNaN(amount) || !recordDate;
      if (hasError) errorCount++;
      preview.push({ row: i, category, amount: isNaN(amount) ? 0 : amount, recordDate, status: hasError ? "error" : "ok", message: hasError ? "Missing or invalid category, amount, or date" : undefined });
    }
    res.json({ totalRows: lines.length - 1, previewRows: preview.length, errorCount, preview });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/expenses/import", async (req, res): Promise<void> => {
  const body = validateBody(req, res, importSchema);
  if (!body) return;
  try {
    const lines = body.csvData.split("\n").filter((l) => l.trim());
    const batch = await db
      .insert(importBatchesTable)
      .values({
        importType: "expense",
        fileName: body.fileName || "expenses.csv",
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
        const category = vals[headers.indexOf("category")]?.trim() || "maintenance";
        const amount = parseFloat(vals[headers.indexOf("amount")]?.trim() || "0");
        const recordDate = vals[headers.indexOf("date")]?.trim() || new Date().toISOString().split("T")[0];
        await db.insert(expenseRecordsTable).values({
          residenceId: body.residenceId,
          periodId: body.periodId ?? null,
          category,
          amount: amount.toString(),
          approvalStatus: "pending",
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
