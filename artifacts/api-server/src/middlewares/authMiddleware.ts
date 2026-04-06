/**
 * Authentication & Authorization Middleware
 *
 * Uses @clerk/express to verify JWT tokens on protected routes.
 * getAuth(req) returns auth state including userId and session claims.
 *
 * Roles are stored as Clerk public_metadata: `{ role: string }`.
 * Supported roles: super_admin, university_admin, property_manager,
 *                  finance_officer, investor, auditor
 */

import type { RequestHandler } from "express";
import { getAuth } from "@clerk/express";

export interface AuthenticatedUser {
  userId: string;
  role: string | null;
}

function extractRole(req: Parameters<RequestHandler>[0]): string | null {
  const auth = getAuth(req);
  const claims = auth.sessionClaims;
  if (!claims) return null;

  const metadata =
    (claims["public_metadata"] as Record<string, unknown> | undefined) ??
    (claims["metadata"] as Record<string, unknown> | undefined) ??
    {};

  const role = metadata["role"];
  return typeof role === "string" ? role : null;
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
 * Role is read from Clerk session public_metadata claim `role`.
 * In development (NODE_ENV=development), if no role is set on the token,
 * access is granted to mirror local dev workflow.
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

    const role = extractRole(req);

    if (process.env.NODE_ENV === "development" && !role) {
      next();
      return;
    }

    if (role && roles.includes(role)) {
      next();
      return;
    }

    res.status(403).json({
      error: `Forbidden: requires one of roles [${roles.join(", ")}]`,
    });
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

export const FINANCE_ROLES = [
  ROLES.SUPER_ADMIN,
  ROLES.UNIVERSITY_ADMIN,
  ROLES.FINANCE_OFFICER,
];

export const ALL_STAFF_ROLES = [...ADMIN_ROLES, ROLES.AUDITOR];

export const ALL_ROLES = [...ALL_STAFF_ROLES, ROLES.INVESTOR];
