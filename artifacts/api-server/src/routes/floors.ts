import { Router } from "express";
import { db } from "@workspace/db";
import { floorsTable } from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";

const router = Router();

router.get("/residences/:residenceId/floors", async (req, res): Promise<void> => {
  try {
    const residenceId = parseInt(req.params.residenceId);
    const rows = await db
      .select()
      .from(floorsTable)
      .where(eq(floorsTable.residenceId, residenceId));
    res.json(rows);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/residences/:residenceId/floors", async (req, res): Promise<void> => {
  try {
    const residenceId = parseInt(req.params.residenceId);
    const inserted = await db
      .insert(floorsTable)
      .values({ ...req.body, residenceId })
      .returning();
    res.status(201).json(inserted[0]);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/floors/:id", async (req, res): Promise<void> => {
  try {
    const id = parseInt(req.params.id);
    const updated = await db
      .update(floorsTable)
      .set(req.body)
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
  try {
    const id = parseInt(req.params.id);
    await db.delete(floorsTable).where(eq(floorsTable.id, id));
    res.status(204).send();
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
