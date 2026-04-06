import { Router } from "express";
import { z } from "zod/v4";
import { db } from "@workspace/db";
import { rolesTable, insertRoleSchema } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { validateBody, validateIntParam } from "../lib/validate";

const router = Router();

const updateRoleSchema = insertRoleSchema.partial();

router.get("/roles", async (req, res): Promise<void> => {
  try {
    const rows = await db.select().from(rolesTable).orderBy(rolesTable.name);
    res.json(rows);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/roles/:id", async (req, res): Promise<void> => {
  const id = validateIntParam(req, res, "id");
  if (!id) return;
  try {
    const rows = await db.select().from(rolesTable).where(eq(rolesTable.id, id));
    if (!rows.length) { res.status(404).json({ error: "Not found" }); return; }
    res.json(rows[0]);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/roles", async (req, res): Promise<void> => {
  const body = validateBody(req, res, insertRoleSchema);
  if (!body) return;
  try {
    const rows = await db.insert(rolesTable).values(body).returning();
    res.status(201).json(rows[0]);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/roles/:id", async (req, res): Promise<void> => {
  const id = validateIntParam(req, res, "id");
  if (!id) return;
  const body = validateBody(req, res, updateRoleSchema);
  if (!body) return;
  try {
    const rows = await db
      .update(rolesTable)
      .set({ ...body, updatedAt: new Date() })
      .where(eq(rolesTable.id, id))
      .returning();
    if (!rows.length) { res.status(404).json({ error: "Not found" }); return; }
    res.json(rows[0]);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/roles/:id", async (req, res): Promise<void> => {
  const id = validateIntParam(req, res, "id");
  if (!id) return;
  try {
    await db.delete(rolesTable).where(eq(rolesTable.id, id));
    res.status(204).send();
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
