import { Router, type IRouter } from "express";
import { db, jobApplicationsTable } from "@workspace/db";
import { eq, sql, and, gte, desc } from "drizzle-orm";
import { requireAuth } from "../lib/auth";

const router: IRouter = Router();

// GET /analytics/applications — get application analytics
router.get("/analytics/applications", requireAuth, async (req, res): Promise<void> => {
  const userId = req.user!.userId;

  // Get applications per month for the last 12 months
  const twelveMonthsAgo = new Date();
  twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 12);

  const monthlyApplications = await db
    .select({
      year: sql<number>`EXTRACT(YEAR FROM ${jobApplicationsTable.applicationDate})`,
      month: sql<number>`EXTRACT(MONTH FROM ${jobApplicationsTable.applicationDate})`,
      count: sql<number>`COUNT(*)`,
    })
    .from(jobApplicationsTable)
    .where(
      and(
        eq(jobApplicationsTable.userId, userId),
        gte(jobApplicationsTable.applicationDate, twelveMonthsAgo)
      )
    )
    .groupBy(sql`EXTRACT(YEAR FROM ${jobApplicationsTable.applicationDate})`, sql`EXTRACT(MONTH FROM ${jobApplicationsTable.applicationDate})`)
    .orderBy(sql`EXTRACT(YEAR FROM ${jobApplicationsTable.applicationDate})`, sql`EXTRACT(MONTH FROM ${jobApplicationsTable.applicationDate})`);

  // Get status breakdown
  const statusBreakdown = await db
    .select({
      status: jobApplicationsTable.status,
      count: sql<number>`COUNT(*)`,
    })
    .from(jobApplicationsTable)
    .where(eq(jobApplicationsTable.userId, userId))
    .groupBy(jobApplicationsTable.status);

  // Calculate conversion rates
  const totalResult = await db
    .select({ count: sql<number>`COUNT(*)` })
    .from(jobApplicationsTable)
    .where(eq(jobApplicationsTable.userId, userId));

  const total = Number(totalResult[0]?.count ?? 0);

  const interviewCount = statusBreakdown
    .filter((s) =>
      ["interview_scheduled", "hr_round", "technical_round", "offer_received"].includes(s.status)
    )
    .reduce((acc, s) => acc + Number(s.count), 0);

  const offerCount = statusBreakdown
    .filter((s) => s.status === "offer_received")
    .reduce((acc, s) => acc + Number(s.count), 0);

  const rejectedCount = statusBreakdown
    .filter((s) => s.status === "rejected")
    .reduce((acc, s) => acc + Number(s.count), 0);

  const appliedCount = statusBreakdown
    .filter((s) => s.status !== "saved")
    .reduce((acc, s) => acc + Number(s.count), 0);

  // Interview conversion rate: interviews / applied (not saved)
  const interviewConversionRate = appliedCount > 0 ? (interviewCount / appliedCount) * 100 : 0;

  // Offer rate: offers / total
  const offerRate = total > 0 ? (offerCount / total) * 100 : 0;

  // Rejection rate: rejected / total
  const rejectionRate = total > 0 ? (rejectedCount / total) * 100 : 0;

  // Success ratio: offers / (offers + rejected)
  const successRatio = offerCount + rejectedCount > 0
    ? (offerCount / (offerCount + rejectedCount)) * 100
    : 0;

  res.json({
    applicationsPerMonth: monthlyApplications.map((m) => ({
      month: Number(m.month),
      year: Number(m.year),
      count: Number(m.count),
    })),
    interviewConversionRate: Math.round(interviewConversionRate * 10) / 10,
    offerRate: Math.round(offerRate * 10) / 10,
    rejectionRate: Math.round(rejectionRate * 10) / 10,
    successRatio: Math.round(successRatio * 10) / 10,
    statusBreakdown: statusBreakdown.map((s) => ({
      status: s.status,
      count: Number(s.count),
    })),
  });
});

export default router;
