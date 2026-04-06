import { Router } from "express";
import { db } from "@workspace/db";
import { floorsTable, insertFloorSchema } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { validateBody, validateIntParam } from "../lib/validate";

const router = Router();

const createFloorSchema = insertFloorSchema.omit({ residenceId: true });
const updateFloorSchema = insertFloorSchema.partial();

router.get("/residences/:residenceId/floors", async (req, res): Promise<void> => {
  const residenceId = validateIntParam(req, res, "residenceId");
  if (!residenceId) return;
  try {
    const rows = await db.select().from(floorsTable).where(eq(floorsTable.residenceId, residenceId));
    res.json(rows);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/residences/:residenceId/floors", async (req, res): Promise<void> => {
  const residenceId = validateIntParam(req, res, "residenceId");
  if (!residenceId) return;
  const body = validateBody(req, res, createFloorSchema);
  if (!body) return;
  try {
    const inserted = await db
      .insert(floorsTable)
      .values({ ...body, residenceId })
      .returning();
    res.status(201).json(inserted[0]);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/floors/:id", async (req, res): Promise<void> => {
  const id = validateIntParam(req, res, "id");
  if (!id) return;
  const body = validateBody(req, res, updateFloorSchema);
  if (!body) return;
  try {
    const updated = await db
      .update(floorsTable)
      .set(body)
      .where(eq(floorsTable.id, id))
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

router.delete("/floors/:id", async (req, res): Promise<void> => {
  const id = validateIntParam(req, res, "id");
  if (!id) return;
  try {
    await db.delete(floorsTable).where(eq(floorsTable.id, id));
    res.status(204).send();
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
