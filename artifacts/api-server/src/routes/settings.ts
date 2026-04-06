import { Router } from "express";
import { z } from "zod/v4";
import { db } from "@workspace/db";
import { systemSettingsTable, insertSystemSettingSchema } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { validateBody, validateQuery } from "../lib/validate";
import { getAuth } from "@clerk/express";

const router = Router();

const settingQuerySchema = z.object({
  category: z.string().optional(),
});

const upsertSettingSchema = insertSystemSettingSchema.extend({
  key: z.string().min(1),
  value: z.string().nullable().optional(),
});

router.get("/settings", async (req, res): Promise<void> => {
  const query = validateQuery(req, res, settingQuerySchema);
  if (!query) return;
  try {
    const rows = await db.select().from(systemSettingsTable).orderBy(systemSettingsTable.category);
    const filtered = query.category ? rows.filter((r) => r.category === query.category) : rows;
    res.json(filtered);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/settings/:key", async (req, res): Promise<void> => {
  const key = req.params.key;
  const body = validateBody(req, res, upsertSettingSchema.omit({ key: true }));
  if (!body) return;
  const { userId } = getAuth(req);
  try {
    const existing = await db.select().from(systemSettingsTable).where(eq(systemSettingsTable.key, key));
    if (existing.length) {
      const rows = await db
        .update(systemSettingsTable)
        .set({ ...body, key, updatedBy: userId ?? "system", updatedAt: new Date() })
        .where(eq(systemSettingsTable.key, key))
        .returning();
      res.json(rows[0]);
    } else {
      const rows = await db
        .insert(systemSettingsTable)
        .values({ ...body, key, updatedBy: userId ?? "system" })
        .returning();
      res.status(201).json(rows[0]);
    }
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/settings/:key", async (req, res): Promise<void> => {
  const key = req.params.key;
  try {
    await db.delete(systemSettingsTable).where(eq(systemSettingsTable.key, key));
    res.status(204).send();
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
