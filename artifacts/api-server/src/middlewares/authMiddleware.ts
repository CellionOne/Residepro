import * as oidc from "openid-client";
import { type Request, type Response, type NextFunction, type RequestHandler } from "express";
import type { AuthUser } from "@workspace/api-zod";
import {
  clearSession,
  getOidcConfig,
  getSessionId,
  getSession,
  updateSession,
  type SessionData,
} from "../lib/auth";

declare global {
  namespace Express {
    interface User extends AuthUser {}

    interface Request {
      isAuthenticated(): this is AuthedRequest;
      user?: User | undefined;
    }

    export interface AuthedRequest {
      user: User;
    }
  }
}

async function refreshIfExpired(
  sid: string,
  session: SessionData,
): Promise<SessionData | null> {
  const now = Math.floor(Date.now() / 1000);
  if (!session.expires_at || now <= session.expires_at) return session;

  if (!session.refresh_token) return null;

  try {
    const config = await getOidcConfig();
    const tokens = await oidc.refreshTokenGrant(
      config,
      session.refresh_token,
    );
    session.access_token = tokens.access_token;
    session.refresh_token = tokens.refresh_token ?? session.refresh_token;
    session.expires_at = tokens.expiresIn()
      ? now + tokens.expiresIn()!
      : session.expires_at;
    await updateSession(sid, session);
    return session;
  } catch {
    return null;
  }
}

export async function authMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  req.isAuthenticated = function (this: Request) {
    return this.user != null;
  } as Request["isAuthenticated"];

  const sid = getSessionId(req);
  if (!sid) {
    next();
    return;
  }

  const session = await getSession(sid);
  if (!session?.user?.id) {
    await clearSession(res, sid);
    next();
    return;
  }

  const refreshed = await refreshIfExpired(sid, session);
  if (!refreshed) {
    await clearSession(res, sid);
    next();
    return;
  }

  req.user = refreshed.user;
  next();
}

/**
 * requireAuth — returns 401 if the request has no valid session.
 */
export const requireAuth: RequestHandler = (req, res, next) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized: authentication required" });
    return;
  }
  next();
};

/**
 * requireRoles — ensures the authenticated user has one of the allowed roles.
 * Role is stored in the session and sourced from the users table on login.
 */
export function requireRoles(...roles: string[]): RequestHandler {
  return (req, res, next) => {
    if (!req.isAuthenticated()) {
      res.status(401).json({ error: "Unauthorized: authentication required" });
      return;
    }

    const role = req.user.role;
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
