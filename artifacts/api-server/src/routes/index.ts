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
import investorPortalRouter from "./investor-portal";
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

router.use(requireAuth);

router.use(requireRoles(...ALL_STAFF_ROLES), dashboardRouter);
router.use(requireRoles(...ADMIN_ROLES), residencesRouter);
router.use(requireRoles(...ADMIN_ROLES), floorsRouter);
router.use(requireRoles(...ADMIN_ROLES), roomsRouter);
router.use(requireRoles(...ADMIN_ROLES), bedSpacesRouter);
router.use(requireRoles(...ADMIN_ROLES), investorsRouter);
router.use(requireRoles(...ADMIN_ROLES), offeringsRouter);
router.use(requireRoles(...ADMIN_ROLES), ownershipRouter);
router.use(requireRoles(...ADMIN_ROLES), occupancyRouter);
router.use(
  requireRoles(ROLES.SUPER_ADMIN, ROLES.UNIVERSITY_ADMIN, ROLES.FINANCE_OFFICER),
  revenueRouter
);
router.use(
  requireRoles(ROLES.SUPER_ADMIN, ROLES.UNIVERSITY_ADMIN, ROLES.FINANCE_OFFICER, ROLES.PROPERTY_MANAGER),
  expensesRouter
);
router.use(
  requireRoles(ROLES.SUPER_ADMIN, ROLES.UNIVERSITY_ADMIN, ROLES.FINANCE_OFFICER),
  periodsRouter
);
router.use(
  requireRoles(ROLES.SUPER_ADMIN, ROLES.UNIVERSITY_ADMIN, ROLES.FINANCE_OFFICER),
  statementsRouter
);
router.use(requireRoles(...ADMIN_ROLES), noticesRouter);
router.use(requireRoles(ROLES.SUPER_ADMIN, ROLES.AUDITOR), auditRouter);
router.use(requireRoles(...ALL_STAFF_ROLES), reportsRouter);
router.use(requireRoles(ROLES.INVESTOR), investorPortalRouter);
router.use(requireRoles(ROLES.SUPER_ADMIN, ROLES.UNIVERSITY_ADMIN), usersRouter);
router.use(requireRoles(ROLES.SUPER_ADMIN, ROLES.UNIVERSITY_ADMIN), settingsRouter);
router.use(requireRoles(ROLES.SUPER_ADMIN, ROLES.UNIVERSITY_ADMIN), rolesRouter);

export default router;
