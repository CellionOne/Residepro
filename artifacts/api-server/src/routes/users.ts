import { Router } from "express";
import { z } from "zod/v4";
import { db } from "@workspace/db";
import { usersTable, insertUserSchema } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { validateBody, validateIntParam, validateQuery } from "../lib/validate";

const router = Router();

const VALID_ROLES = ["super_admin", "university_admin", "property_manager", "finance_officer", "investor", "auditor"] as const;

const userQuerySchema = z.object({
  role: z.string().optional(),
  isActive: z.coerce.boolean().optional(),
});

const createUserSchema = insertUserSchema.extend({
  role: z.enum(VALID_ROLES),
});

const updateUserSchema = createUserSchema.partial();

router.get("/users", async (req, res): Promise<void> => {
  const query = validateQuery(req, res, userQuerySchema);
  if (!query) return;
  try {
    const rows = await db.select().from(usersTable).orderBy(usersTable.createdAt);
    const filtered = rows.filter((u) => {
      if (query.role && u.role !== query.role) return false;
      if (query.isActive !== undefined && u.isActive !== query.isActive) return false;
      return true;
    });
    res.json(filtered);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/users/:id", async (req, res): Promise<void> => {
  const id = validateIntParam(req, res, "id");
  if (!id) return;
  try {
    const rows = await db.select().from(usersTable).where(eq(usersTable.id, id));
    if (!rows.length) { res.status(404).json({ error: "Not found" }); return; }
    res.json(rows[0]);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/users", async (req, res): Promise<void> => {
  const body = validateBody(req, res, createUserSchema);
  if (!body) return;
  try {
    const rows = await db.insert(usersTable).values(body).returning();
    res.status(201).json(rows[0]);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/users/:id", async (req, res): Promise<void> => {
  const id = validateIntParam(req, res, "id");
  if (!id) return;
  const body = validateBody(req, res, updateUserSchema);
  if (!body) return;
  try {
    const rows = await db
      .update(usersTable)
      .set({ ...body, updatedAt: new Date() })
      .where(eq(usersTable.id, id))
      .returning();
    if (!rows.length) { res.status(404).json({ error: "Not found" }); return; }
    res.json(rows[0]);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/users/:id", async (req, res): Promise<void> => {
  const id = validateIntParam(req, res, "id");
  if (!id) return;
  try {
    await db.delete(usersTable).where(eq(usersTable.id, id));
    res.status(204).send();
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
