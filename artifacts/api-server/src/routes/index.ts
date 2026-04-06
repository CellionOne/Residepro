import { Router, type IRouter } from "express";
import {
  requireAuth,
  requireRoles,
  ROLES,
  ADMIN_ROLES,
  FINANCE_ROLES,
  ALL_STAFF_ROLES,
  ALL_ROLES,
} from "../middlewares/authMiddleware";
import healthRouter from "./health";
import authRouter from "./auth";
import storageRouter from "./storage";
import investorPortalRouter from "./investor-portal";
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
router.use("/investor",    requireRoles(ROLES.INVESTOR));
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
router.use("/kyc",         requireRoles(...ADMIN_ROLES));
router.use("/marketplace", requireRoles(ROLES.INVESTOR));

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
router.use(kycRouter);
router.use(marketplaceRouter);
router.use(usersRouter);
router.use(settingsRouter);
router.use(rolesRouter);

export default router;
