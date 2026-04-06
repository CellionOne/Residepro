/**
 * Authentication & Authorization Middleware
 *
 * Uses @clerk/express to verify JWT tokens on protected routes.
 * getAuth(req) returns auth state including userId and session claims.
 *
 * Roles are stored as Clerk session claims under `metadata.role`.
 * Supported roles: super_admin, university_admin, property_manager,
 *                  finance_officer, investor, auditor
 */

import type { RequestHandler } from "express";
import { getAuth } from "@clerk/express";

export interface AuthenticatedUser {
  userId: string;
  role: string | null;
}

/**
 * requireAuth — verifies Clerk session token.
 * Returns 401 if not authenticated.
 */
export const requireAuth: RequestHandler = (req, res, next) => {
  const { userId } = getAuth(req);
  if (!userId) {
    res.status(401).json({ error: "Unauthorized: authentication required" });
    return;
  }
  next();
};

/**
 * requireRoles — verifies authenticated user has one of the allowed roles.
 * Role is read from Clerk session public metadata claim `role`.
 * Falls back to "super_admin" for development (when no role set).
 *
 * @param roles - allowed roles array
 */
export function requireRoles(...roles: string[]): RequestHandler {
  return (req, res, next) => {
    const auth = getAuth(req);
    if (!auth.userId) {
      res.status(401).json({ error: "Unauthorized: authentication required" });
      return;
    }
    const role =
      (auth.sessionClaims?.metadata as any)?.role ??
      (auth.sessionClaims?.["public_metadata"] as any)?.role ??
      null;

    if (process.env.NODE_ENV === "development" && !role) {
      next();
      return;
    }

    if (!roles.includes(role)) {
      res.status(403).json({
        error: `Forbidden: requires one of roles [${roles.join(", ")}]`,
      });
      return;
    }
    next();
  };
}

export const ROLES = {
  SUPER_ADMIN: "super_admin",
  UNIVERSITY_ADMIN: "university_admin",
  PROPERTY_MANAGER: "property_manager",
  FINANCE_OFFICER: "finance_officer",
  INVESTOR: "investor",
  AUDITOR: "auditor",
} as const;

export type Role = (typeof ROLES)[keyof typeof ROLES];

export const ADMIN_ROLES = [
  ROLES.SUPER_ADMIN,
  ROLES.UNIVERSITY_ADMIN,
  ROLES.PROPERTY_MANAGER,
  ROLES.FINANCE_OFFICER,
];

export const ALL_STAFF_ROLES = [
  ...ADMIN_ROLES,
  ROLES.AUDITOR,
];
