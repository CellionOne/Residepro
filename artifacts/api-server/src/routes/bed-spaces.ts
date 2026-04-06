import { Router } from "express";
import { db } from "@workspace/db";
import { bedSpacesTable } from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";

const router = Router();

router.get("/bed-spaces", async (req, res): Promise<void> => {
  try {
    const { residenceId, roomId, status } = req.query;
    let query = db.select().from(bedSpacesTable).$dynamic();
    const conditions = [];
    if (residenceId) conditions.push(eq(bedSpacesTable.residenceId, parseInt(residenceId as string)));
    if (roomId) conditions.push(eq(bedSpacesTable.roomId, parseInt(roomId as string)));
    if (status) conditions.push(eq(bedSpacesTable.status, status as string));
    if (conditions.length) query = query.where(and(...conditions));
    const rows = await query;
    res.json(rows);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/bed-spaces", async (req, res): Promise<void> => {
  try {
    const inserted = await db
      .insert(bedSpacesTable)
      .values(req.body)
      .returning();
    res.status(201).json(inserted[0]);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/bed-spaces/:id", async (req, res): Promise<void> => {
  try {
    const id = parseInt(req.params.id);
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
  try {
    const id = parseInt(req.params.id);
    const updated = await db
      .update(bedSpacesTable)
      .set({ ...req.body, updatedAt: new Date() })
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

export default router;
