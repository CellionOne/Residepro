import { Router } from "express";
import { db } from "@workspace/db";
import { roomsTable } from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";

const router = Router();

router.get("/rooms", async (req, res): Promise<void> => {
  try {
    const { residenceId, floorId, status } = req.query;
    let query = db.select().from(roomsTable).$dynamic();
    const conditions = [];
    if (residenceId) conditions.push(eq(roomsTable.residenceId, parseInt(residenceId as string)));
    if (floorId) conditions.push(eq(roomsTable.floorId as any, parseInt(floorId as string)));
    if (status) conditions.push(eq(roomsTable.status, status as string));
    if (conditions.length) query = query.where(and(...conditions));
    const rows = await query;
    res.json(rows);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/rooms", async (req, res): Promise<void> => {
  try {
    const inserted = await db
      .insert(roomsTable)
      .values(req.body)
      .returning();
    res.status(201).json(inserted[0]);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/rooms/:id", async (req, res): Promise<void> => {
  try {
    const id = parseInt(req.params.id);
    const rows = await db.select().from(roomsTable).where(eq(roomsTable.id, id));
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

router.patch("/rooms/:id", async (req, res): Promise<void> => {
  try {
    const id = parseInt(req.params.id);
    const updated = await db
      .update(roomsTable)
      .set({ ...req.body, updatedAt: new Date() })
      .where(eq(roomsTable.id, id))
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

router.delete("/rooms/:id", async (req, res): Promise<void> => {
  try {
    const id = parseInt(req.params.id);
    await db.delete(roomsTable).where(eq(roomsTable.id, id));
    res.status(204).send();
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
