import { Router } from "express";
import { db } from "@workspace/db";
import { auditLogsTable } from "@workspace/db/schema";
import { eq, and, desc } from "drizzle-orm";
import { sql } from "drizzle-orm";

const router = Router();

router.get("/audit", async (req, res): Promise<void> => {
  try {
    const { entityType, userId, limit } = req.query;
    const conditions = [];
    if (entityType) conditions.push(eq(auditLogsTable.entityType, entityType as string));
    if (userId) conditions.push(eq(auditLogsTable.userId as any, userId as string));

    const limitNum = limit ? parseInt(limit as string) : 50;
    const rows = await db
      .select()
      .from(auditLogsTable)
      .where(conditions.length ? and(...conditions) : undefined)
      .orderBy(desc(auditLogsTable.createdAt))
      .limit(limitNum);

    res.json(rows);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
