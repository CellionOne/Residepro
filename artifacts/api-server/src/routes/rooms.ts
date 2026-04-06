import { Router } from "express";
import { z } from "zod/v4";
import { db } from "@workspace/db";
import { roomsTable, insertRoomSchema } from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";
import { validateBody, validateIntParam, validateQuery } from "../lib/validate";

const router = Router();

const updateRoomSchema = insertRoomSchema.partial();

const roomQuerySchema = z.object({
  residenceId: z.coerce.number().optional(),
  floorId: z.coerce.number().optional(),
  status: z.string().optional(),
});

router.get("/rooms", async (req, res): Promise<void> => {
  const query = validateQuery(req, res, roomQuerySchema);
  if (!query) return;
  try {
    const conditions = [];
    if (query.residenceId) conditions.push(eq(roomsTable.residenceId, query.residenceId));
    if (query.floorId) conditions.push(eq(roomsTable.floorId as Parameters<typeof eq>[0], query.floorId));
    if (query.status) conditions.push(eq(roomsTable.status, query.status));

    let q = db.select().from(roomsTable).$dynamic();
    if (conditions.length) q = q.where(and(...conditions));
    const rows = await q;
    res.json(rows);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/rooms", async (req, res): Promise<void> => {
  const body = validateBody(req, res, insertRoomSchema);
  if (!body) return;
  try {
    const inserted = await db.insert(roomsTable).values(body).returning();
    res.status(201).json(inserted[0]);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/rooms/:id", async (req, res): Promise<void> => {
  const id = validateIntParam(req, res, "id");
  if (!id) return;
  try {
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
  const id = validateIntParam(req, res, "id");
  if (!id) return;
  const body = validateBody(req, res, updateRoomSchema);
  if (!body) return;
  try {
    const updated = await db
      .update(roomsTable)
      .set({ ...body, updatedAt: new Date() })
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
  const id = validateIntParam(req, res, "id");
  if (!id) return;
  try {
    await db.delete(roomsTable).where(eq(roomsTable.id, id));
    res.status(204).send();
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
