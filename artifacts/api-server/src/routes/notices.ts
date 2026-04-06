import { Router } from "express";
import { db } from "@workspace/db";
import { noticesTable, insertNoticeSchema } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { validateBody, validateIntParam } from "../lib/validate";

const router = Router();

const updateNoticeSchema = insertNoticeSchema.partial();

router.get("/notices", async (req, res): Promise<void> => {
  try {
    const rows = await db.select().from(noticesTable);
    res.json(rows);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/notices", async (req, res): Promise<void> => {
  const body = validateBody(req, res, insertNoticeSchema);
  if (!body) return;
  try {
    const inserted = await db.insert(noticesTable).values(body).returning();
    res.status(201).json(inserted[0]);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/notices/:id", async (req, res): Promise<void> => {
  const id = validateIntParam(req, res, "id");
  if (!id) return;
  const body = validateBody(req, res, updateNoticeSchema);
  if (!body) return;
  try {
    const updated = await db
      .update(noticesTable)
      .set({ ...body, updatedAt: new Date() })
      .where(eq(noticesTable.id, id))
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

router.delete("/notices/:id", async (req, res): Promise<void> => {
  const id = validateIntParam(req, res, "id");
  if (!id) return;
  try {
    await db.delete(noticesTable).where(eq(noticesTable.id, id));
    res.status(204).send();
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
