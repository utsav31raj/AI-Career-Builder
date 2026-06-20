import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import profileRouter from "./profile";
import resumeRouter from "./resume";
import resumeAnalysisRouter from "./resumeAnalysis";
import dashboardRouter from "./dashboard";
import jobsRouter from "./jobs";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(profileRouter);
router.use(resumeRouter);
router.use(resumeAnalysisRouter);
router.use(dashboardRouter);
router.use(jobsRouter);

export default router;
