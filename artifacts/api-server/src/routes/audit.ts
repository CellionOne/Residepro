import { Router } from "express";
import { z } from "zod/v4";
import { db } from "@workspace/db";
import { auditLogsTable } from "@workspace/db/schema";
import { eq, and, desc } from "drizzle-orm";
import { validateQuery } from "../lib/validate";

const router = Router();

const auditQuerySchema = z.object({
  entityType: z.string().optional(),
  userId: z.string().optional(),
  limit: z.coerce.number().min(1).max(500).default(50),
});

router.get("/audit", async (req, res): Promise<void> => {
  const query = validateQuery(req, res, auditQuerySchema);
  if (!query) return;
  try {
    const conditions = [];
    if (query.entityType) conditions.push(eq(auditLogsTable.entityType, query.entityType));
    if (query.userId) conditions.push(eq(auditLogsTable.userId as Parameters<typeof eq>[0], query.userId));

    const rows = await db
      .select()
      .from(auditLogsTable)
      .where(conditions.length ? and(...conditions) : undefined)
      .orderBy(desc(auditLogsTable.createdAt))
      .limit(query.limit);

    res.json(rows);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
