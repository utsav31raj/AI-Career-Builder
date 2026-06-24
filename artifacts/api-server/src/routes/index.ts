import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import profileRouter from "./profile";
import resumeRouter from "./resume";
import resumeAnalysisRouter from "./resumeAnalysis";
import dashboardRouter from "./dashboard";
import jobsRouter from "./jobs";
import jobAggregationRouter from "./jobAggregation";
import applicationsRouter from "./applications";
import analyticsRouter from "./analytics";
import aiAssistantRouter from "./aiAssistant";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(profileRouter);
router.use(resumeRouter);
router.use(resumeAnalysisRouter);
router.use(dashboardRouter);
router.use(jobsRouter);
router.use(jobAggregationRouter);
router.use(applicationsRouter);
router.use(analyticsRouter);
router.use(aiAssistantRouter);

export default router;
