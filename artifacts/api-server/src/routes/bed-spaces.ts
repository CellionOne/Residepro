import { Router } from "express";
import { z } from "zod/v4";
import { db } from "@workspace/db";
import { bedSpacesTable, insertBedSpaceSchema } from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";
import { validateBody, validateIntParam, validateQuery } from "../lib/validate";

const router = Router();

const updateBedSpaceSchema = insertBedSpaceSchema.partial();

const bedSpaceQuerySchema = z.object({
  residenceId: z.coerce.number().optional(),
  roomId: z.coerce.number().optional(),
  status: z.string().optional(),
});

router.get("/bed-spaces", async (req, res): Promise<void> => {
  const query = validateQuery(req, res, bedSpaceQuerySchema);
  if (!query) return;
  try {
    const conditions = [];
    if (query.residenceId) conditions.push(eq(bedSpacesTable.residenceId, query.residenceId));
    if (query.roomId) conditions.push(eq(bedSpacesTable.roomId, query.roomId));
    if (query.status) conditions.push(eq(bedSpacesTable.status, query.status));

    let q = db.select().from(bedSpacesTable).$dynamic();
    if (conditions.length) q = q.where(and(...conditions));
    const rows = await q;
    res.json(rows);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/bed-spaces", async (req, res): Promise<void> => {
  const body = validateBody(req, res, insertBedSpaceSchema);
  if (!body) return;
  try {
    const inserted = await db.insert(bedSpacesTable).values(body).returning();
    res.status(201).json(inserted[0]);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/bed-spaces/:id", async (req, res): Promise<void> => {
  const id = validateIntParam(req, res, "id");
  if (!id) return;
  try {
    const rows = await db.select().from(bedSpacesTable).where(eq(bedSpacesTable.id, id));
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

router.patch("/bed-spaces/:id", async (req, res): Promise<void> => {
  const id = validateIntParam(req, res, "id");
  if (!id) return;
  const body = validateBody(req, res, updateBedSpaceSchema);
  if (!body) return;
  try {
    const updated = await db
      .update(bedSpacesTable)
      .set({ ...body, updatedAt: new Date() })
      .where(eq(bedSpacesTable.id, id))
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

router.delete("/bed-spaces/:id", async (req, res): Promise<void> => {
  const id = validateIntParam(req, res, "id");
  if (!id) return;
  try {
    const deleted = await db.delete(bedSpacesTable).where(eq(bedSpacesTable.id, id)).returning();
    if (!deleted.length) {
      res.status(404).json({ error: "Not found" });
      return;
    }
    res.status(204).end();
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
