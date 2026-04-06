import { Router } from "express";
import { db } from "@workspace/db";
import {
  expenseRecordsTable,
  residencesTable,
  importBatchesTable,
} from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";

const router = Router();

const fmt = (r: any) => ({ ...r, amount: r.amount ? parseFloat(r.amount) : 0 });

router.get("/expenses", async (req, res): Promise<void> => {
  try {
    const { residenceId, periodId, approvalStatus } = req.query;
    const conditions = [];
    if (residenceId) conditions.push(eq(expenseRecordsTable.residenceId, parseInt(residenceId as string)));
    if (periodId) conditions.push(eq(expenseRecordsTable.periodId as any, parseInt(periodId as string)));
    if (approvalStatus) conditions.push(eq(expenseRecordsTable.approvalStatus, approvalStatus as string));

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

router.post("/expenses", async (req, res): Promise<void> => {
  try {
    const inserted = await db
      .insert(expenseRecordsTable)
      .values({ ...req.body, approvalStatus: "pending" })
      .returning();
    res.status(201).json(fmt(inserted[0]));
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/expenses/:id", async (req, res): Promise<void> => {
  try {
    const id = parseInt(req.params.id);
    const updated = await db
      .update(expenseRecordsTable)
      .set({ ...req.body, updatedAt: new Date() })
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
  try {
    const id = parseInt(req.params.id);
    await db.delete(expenseRecordsTable).where(eq(expenseRecordsTable.id, id));
    res.status(204).send();
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/expenses/:id/approve", async (req, res): Promise<void> => {
  try {
    const id = parseInt(req.params.id);
    const { approvedBy, notes } = req.body;
    const updated = await db
      .update(expenseRecordsTable)
      .set({
        approvalStatus: "approved",
        approvedBy,
        approvedAt: new Date().toISOString(),
        notes,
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

router.post("/expenses/import", async (req, res): Promise<void> => {
  try {
    const { residenceId, periodId, csvData, fileName } = req.body;
    const lines = (csvData as string).split("\n").filter((l) => l.trim());
    const batch = await db
      .insert(importBatchesTable)
      .values({
        importType: "expenses",
        fileName: fileName || "expenses.csv",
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
          residenceId: parseInt(residenceId),
          periodId: periodId ? parseInt(periodId) : null,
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
