/**
 * Audit Logging Middleware
 *
 * Automatically logs mutating (POST, PUT, PATCH, DELETE) requests
 * to the audit_logs table after a successful response (2xx).
 */

import type { RequestHandler } from "express";
import { getAuth } from "@clerk/express";
import { db } from "@workspace/db";
import { auditLogsTable } from "@workspace/db/schema";
import { logger } from "../lib/logger";

/**
 * Extracts a readable entity type from the request path.
 * e.g. "/api/residences/5" → "residence"
 */
function extractEntityType(path: string): string {
  const segments = path.replace(/^\/api\//, "").split("/").filter(Boolean);
  const rawName = segments[0] ?? "unknown";
  return rawName.replace(/-/g, "_").replace(/s$/, "");
}

function extractEntityId(path: string): string | null {
  const segments = path.replace(/^\/api\//, "").split("/").filter(Boolean);
  const maybeId = segments[1];
  if (maybeId && /^\d+$/.test(maybeId)) return maybeId;
  return null;
}

function actionFromMethod(method: string): string {
  switch (method.toUpperCase()) {
    case "POST": return "create";
    case "PUT":
    case "PATCH": return "update";
    case "DELETE": return "delete";
    default: return method.toLowerCase();
  }
}

/**
 * auditMutations — middleware that auto-logs all mutating requests
 * to the audit_logs table when the response status code is 2xx.
 *
 * Must be applied AFTER express.json() middleware.
 */
function writeAuditLog(
  req: Parameters<RequestHandler>[0],
  statusCode: number,
  bodyId?: unknown
): void {
  if (statusCode < 200 || statusCode >= 300) return;

  const auth = getAuth(req);
  const entityType = extractEntityType(req.path);
  const entityId =
    extractEntityId(req.path) ??
    (bodyId !== undefined && bodyId !== null ? String(bodyId) : null);
  const action = actionFromMethod(req.method ?? "");
  const summary = `${action} ${entityType}${entityId ? ` #${entityId}` : ""}`;

  db.insert(auditLogsTable)
    .values({
      entityType,
      entityId,
      action,
      summary,
      userId: auth?.userId ?? null,
    })
    .execute()
    .catch((err) => logger.error(err, "audit log insert failed"));
}

export const auditMutations: RequestHandler = (req, res, next) => {
  const method = req.method?.toUpperCase();
  if (!["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
    next();
    return;
  }

  const originalJson = res.json.bind(res);
  res.json = (body: unknown) => {
    writeAuditLog(req, res.statusCode, (body as Record<string, unknown>)?.id);
    return originalJson(body);
  };

  const originalSend = res.send.bind(res);
  res.send = (body?: unknown) => {
    if (body === undefined || body === null || body === "") {
      writeAuditLog(req, res.statusCode, undefined);
    }
    return originalSend(body);
  };

  next();
};
