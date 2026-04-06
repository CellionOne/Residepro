import { Router } from "express";
import { z } from "zod/v4";
import { db } from "@workspace/db";
import { systemSettingsTable, insertSystemSettingSchema } from "@workspace/db/schema";
import { eq, inArray } from "drizzle-orm";
import { validateBody, validateQuery } from "../lib/validate";

const router = Router();

const settingQuerySchema = z.object({
  category: z.string().optional(),
});

const upsertSettingSchema = insertSystemSettingSchema.extend({
  key: z.string().min(1),
  value: z.string().nullable().optional(),
});

const paymentPlanBodySchema = z.object({
  surcharge4x: z.number().min(0).max(100),
  surcharge12x: z.number().min(0).max(100),
});

async function upsertSetting(key: string, value: string, description: string, updatedBy: string) {
  const existing = await db.select().from(systemSettingsTable).where(eq(systemSettingsTable.key, key));
  if (existing.length) {
    const rows = await db
      .update(systemSettingsTable)
      .set({ value, updatedBy, updatedAt: new Date() })
      .where(eq(systemSettingsTable.key, key))
      .returning();
    return rows[0];
  } else {
    const rows = await db
      .insert(systemSettingsTable)
      .values({ key, value, description, category: "payment_plans", updatedBy })
      .returning();
    return rows[0];
  }
}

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

// Dedicated payment plans endpoint — GET returns typed surcharge rates
router.get("/settings/payment-plans", async (req, res): Promise<void> => {
  try {
    const rows = await db
      .select()
      .from(systemSettingsTable)
      .where(inArray(systemSettingsTable.key, ["installment_surcharge_4x", "installment_surcharge_12x"]));
    const map = Object.fromEntries(rows.map((r) => [r.key, r.value]));
    res.json({
      surcharge4x: parseFloat(map["installment_surcharge_4x"] ?? "10"),
      surcharge12x: parseFloat(map["installment_surcharge_12x"] ?? "15"),
    });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Dedicated payment plans endpoint — PUT updates both surcharge rates at once
router.put("/settings/payment-plans", async (req, res): Promise<void> => {
  const body = validateBody(req, res, paymentPlanBodySchema);
  if (!body) return;
  const userId = req.user?.id ?? "system";
  try {
    const [s4x, s12x] = await Promise.all([
      upsertSetting("installment_surcharge_4x", String(body.surcharge4x), "Surcharge percentage for 4-installment payment plan", userId),
      upsertSetting("installment_surcharge_12x", String(body.surcharge12x), "Surcharge percentage for 12-installment payment plan", userId),
    ]);
    res.json({
      surcharge4x: parseFloat(s4x.value ?? "10"),
      surcharge12x: parseFloat(s12x.value ?? "15"),
    });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/settings/:key", async (req, res): Promise<void> => {
  const key = req.params.key;
  const body = validateBody(req, res, upsertSettingSchema.omit({ key: true }));
  if (!body) return;
  const userId = req.user?.id;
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
