import { Router, type IRouter, type Request, type Response, type NextFunction } from "express";
import {
  requireAuth,
  requireRoles,
  ROLES,
  ADMIN_ROLES,
  FINANCE_ROLES,
  ALL_STAFF_ROLES,
  ALL_ROLES,
} from "../middlewares/authMiddleware";
import { db } from "@workspace/db";
import { investorRegistrationsTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import healthRouter from "./health";
import authRouter from "./auth";
import storageRouter from "./storage";
import uploadsRouter from "./uploads";
import publicRouter from "./public";
import investorPortalRouter from "./investor-portal";
import investorOfferingsRouter from "./investor-offerings";
import offeringApplicationsRouter from "./offering-applications";
import kycRouter from "./kyc";
import marketplaceRouter from "./marketplace";
import dashboardRouter from "./dashboard";
import residencesRouter from "./residences";
import floorsRouter from "./floors";
import roomsRouter from "./rooms";
import bedSpacesRouter from "./bed-spaces";
import investorsRouter from "./investors";
import offeringsRouter from "./offerings";
import ownershipRouter from "./ownership";
import occupancyRouter from "./occupancy";
import revenueRouter from "./revenue";
import expensesRouter from "./expenses";
import periodsRouter from "./periods";
import statementsRouter from "./statements";
import noticesRouter from "./notices";
import auditRouter from "./audit";
import reportsRouter from "./reports";
import usersRouter from "./users";
import settingsRouter from "./settings";
import rolesRouter from "./roles";

const router: IRouter = Router();

router.use(healthRouter);

// Auth routes must be before requireAuth so /auth/user, /login, /callback, /logout are public
router.use(authRouter);

// Storage routes — public object serving is unauthenticated
router.use(storageRouter);

// Upload routes — auth is checked inline (unauthenticated requests return 401)
router.use(uploadsRouter);

// Public routes (no auth required) — must come before requireAuth
router.use(publicRouter);

router.use(requireAuth);

// Path-scoped guards — each only fires when the path prefix matches the mount point.
// Separated from sub-router mounting so the full path is preserved for sub-router matching.
router.use("/dashboard",   requireRoles(...ALL_STAFF_ROLES));
router.use("/residences",  requireRoles(...ADMIN_ROLES));
router.use("/floors",      requireRoles(...ADMIN_ROLES));
router.use("/rooms",       requireRoles(...ADMIN_ROLES));
router.use("/bed-spaces",  requireRoles(...ADMIN_ROLES));
router.use("/investors",   requireRoles(...ADMIN_ROLES));
router.use("/offerings",   requireRoles(...ADMIN_ROLES));
router.use("/ownership",   requireRoles(...ADMIN_ROLES));
router.use("/occupancy",   requireRoles(...ADMIN_ROLES));
router.use("/revenue",     requireRoles(ROLES.SUPER_ADMIN, ROLES.UNIVERSITY_ADMIN, ROLES.FINANCE_OFFICER));
router.use("/expenses",    requireRoles(ROLES.SUPER_ADMIN, ROLES.UNIVERSITY_ADMIN, ROLES.FINANCE_OFFICER, ROLES.PROPERTY_MANAGER));
router.use("/periods",     requireRoles(ROLES.SUPER_ADMIN, ROLES.UNIVERSITY_ADMIN, ROLES.FINANCE_OFFICER));
router.use("/statements",  requireRoles(ROLES.SUPER_ADMIN, ROLES.UNIVERSITY_ADMIN, ROLES.FINANCE_OFFICER));
router.use("/notices",     requireRoles(...ADMIN_ROLES));
router.use("/audit",       requireRoles(ROLES.SUPER_ADMIN, ROLES.AUDITOR));
router.use("/reports",     requireRoles(...ALL_STAFF_ROLES));
// KYC self-service endpoints: any authenticated user may submit or check their registration.
// POST /investor/register            — submit KYC (any authenticated user)
// GET  /investor/me/registration     — check KYC status (any authenticated user)
// POST /investor-registration        — alias for /investor/register
// GET  /investor-registration/me     — alias for /investor/me/registration
// All other /investor/* routes require investor role AND verified KYC.
router.use("/investor", (req: Request, res: Response, next: NextFunction) => {
  const cleanPath = req.path.split("?")[0].replace(/\/$/, "");
  const isKycSelfService =
    (req.method === "POST" && cleanPath === "/register") ||
    (req.method === "GET" && cleanPath === "/me/registration");
  if (isKycSelfService) { next(); return; }
  // All other investor routes: require investor role
  return requireRoles(ROLES.INVESTOR)(req, res, next);
});
// /investor-registration/* is always self-service (any authenticated user)
// No additional role guard needed — inline auth check in handler
// KYC verification gate for non-exempt investor routes.
// Grandfathering rule: investors with no registration row are allowed through
// (they were created manually by an admin before self-service KYC existed).
// Only block if a registration row exists AND its status is not 'verified'.
router.use("/investor", async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const cleanPath = req.path.split("?")[0].replace(/\/$/, "");
  const isKycSelfService =
    (req.method === "POST" && cleanPath === "/register") ||
    (req.method === "GET" && cleanPath === "/me/registration");
  if (isKycSelfService) { next(); return; }

  try {
    const rows = await db
      .select({ kycStatus: investorRegistrationsTable.kycStatus })
      .from(investorRegistrationsTable)
      .where(eq(investorRegistrationsTable.replitUserId, req.user!.id))
      .limit(1);
    // No registration row → grandfathered manual investor, allow through
    if (!rows.length) { next(); return; }
    if (rows[0].kycStatus !== "verified") {
      res.status(403).json({ error: "KYC verification required. Please complete your identity verification to access the investor portal." });
      return;
    }
    next();
  } catch {
    res.status(500).json({ error: "Internal server error" });
  }
});
router.use("/users",       requireRoles(ROLES.SUPER_ADMIN, ROLES.UNIVERSITY_ADMIN));
// GET /settings/payment-plans is readable by all authenticated users (needed for offerings display)
// All other /settings routes are restricted to admin/finance roles
router.use("/settings", (req, res, next) => {
  const cleanPath = req.path.split("?")[0].replace(/\/$/, "");
  if (req.method === "GET" && cleanPath === "/payment-plans") return next();
  return requireRoles(ROLES.SUPER_ADMIN, ROLES.UNIVERSITY_ADMIN, ROLES.FINANCE_OFFICER)(req, res, next);
});
router.use("/roles",       requireRoles(ROLES.SUPER_ADMIN, ROLES.UNIVERSITY_ADMIN));
// KYC admin endpoints restricted to admin roles; investor self-service endpoints are role-guarded inline
router.use("/kyc",              requireRoles(...ADMIN_ROLES));
// API contract alias admin endpoints (same guard as /kyc)
router.use("/kyc-applications", requireRoles(...ADMIN_ROLES));
router.use("/investor/offerings", requireRoles(ROLES.INVESTOR));
// /investor/offerings KYC gate (same grandfathering rule)
router.use("/investor/offerings", async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const rows = await db
      .select({ kycStatus: investorRegistrationsTable.kycStatus })
      .from(investorRegistrationsTable)
      .where(eq(investorRegistrationsTable.replitUserId, req.user!.id))
      .limit(1);
    if (!rows.length) { next(); return; }
    if (rows[0].kycStatus !== "verified") {
      res.status(403).json({ error: "KYC verification required to access the investment marketplace." });
      return;
    }
    next();
  } catch {
    res.status(500).json({ error: "Internal server error" });
  }
});
router.use("/marketplace", requireRoles(ROLES.INVESTOR));
// Marketplace KYC gate. Same grandfathering rule: no registration row = allowed.
router.use("/marketplace", async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const rows = await db
      .select({ kycStatus: investorRegistrationsTable.kycStatus })
      .from(investorRegistrationsTable)
      .where(eq(investorRegistrationsTable.replitUserId, req.user!.id))
      .limit(1);
    // No registration row → grandfathered manual investor, allow through
    if (!rows.length) { next(); return; }
    if (rows[0].kycStatus !== "verified") {
      res.status(403).json({ error: "KYC verification required to access the investment marketplace." });
      return;
    }
    next();
  } catch {
    res.status(500).json({ error: "Internal server error" });
  }
});

// Sub-routers mounted without path prefix to receive the full path for their own matching
router.use(dashboardRouter);
router.use(residencesRouter);
router.use(floorsRouter);
router.use(roomsRouter);
router.use(bedSpacesRouter);
router.use(investorsRouter);
router.use(offeringsRouter);
router.use(ownershipRouter);
router.use(occupancyRouter);
router.use(revenueRouter);
router.use(expensesRouter);
router.use(periodsRouter);
router.use(statementsRouter);
router.use(noticesRouter);
router.use(auditRouter);
router.use(reportsRouter);
router.use(investorPortalRouter);
router.use(investorOfferingsRouter);
router.use(offeringApplicationsRouter);
router.use(kycRouter);
router.use(marketplaceRouter);
router.use(usersRouter);
router.use(settingsRouter);
router.use(rolesRouter);

export default router;
