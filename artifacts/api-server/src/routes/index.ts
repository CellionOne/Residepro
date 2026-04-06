import { Router, type IRouter } from "express";
import { requireAuth } from "../middlewares/authMiddleware";
import healthRouter from "./health";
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

const router: IRouter = Router();

router.use(healthRouter);

router.use(requireAuth);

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

export default router;
