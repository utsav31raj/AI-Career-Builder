import { Router, type IRouter } from "express";
import { db, jobsTable, resumeAnalysesTable, profilesTable } from "@workspace/db";
import {
  applicationAiAnalysisTable,
  generatedCoverLettersTable,
  interviewPreparationSetsTable,
} from "@workspace/db";
import type { RecommendationType } from "@workspace/db";
import { eq, and, sql } from "drizzle-orm";
import { requireAuth } from "../lib/auth";
import {
  analyzeApplicationReadiness,
  generateCoverLetter,
  generateInterviewPrep,
} from "../lib/aiAssistantEngine";

const router: IRouter = Router();

// GET /ai-assistant/jobs/:jobId/analysis
router.get("/ai-assistant/jobs/:jobId/analysis", requireAuth, async (req, res): Promise<void> => {
  const userId = req.user!.userId;
  const jobId = parseInt(req.params["jobId"] as string);

  if (isNaN(jobId)) {
    res.status(400).json({ error: "Invalid job ID" });
    return;
  }

  const [analysis] = await db
    .select()
    .from(applicationAiAnalysisTable)
    .where(
      and(
        eq(applicationAiAnalysisTable.userId, userId),
        eq(applicationAiAnalysisTable.jobId, jobId)
      )
    );

  if (!analysis) {
    res.status(404).json({ error: "Analysis not found. Generate it first." });
    return;
  }

  res.json(analysis);
});

// POST /ai-assistant/jobs/:jobId/analysis
router.post("/ai-assistant/jobs/:jobId/analysis", requireAuth, async (req, res): Promise<void> => {
  const userId = req.user!.userId;
  const jobId = parseInt(req.params["jobId"] as string);

  if (isNaN(jobId)) {
    res.status(400).json({ error: "Invalid job ID" });
    return;
  }

  // Get job details
  const [job] = await db.select().from(jobsTable).where(eq(jobsTable.id, jobId));
  if (!job) {
    res.status(404).json({ error: "Job not found" });
    return;
  }

  // Get user's resume analysis
  const [resumeAnalysis] = await db
    .select()
    .from(resumeAnalysesTable)
    .where(eq(resumeAnalysesTable.userId, userId));

  if (!resumeAnalysis) {
    res.status(404).json({ error: "Resume analysis not found. Please upload and analyze your resume first." });
    return;
  }

  // Generate analysis
  const result = analyzeApplicationReadiness(resumeAnalysis, {
    jobTitle: job.jobTitle,
    description: job.description,
    companyName: job.companyName,
    location: job.location,
    employmentType: job.employmentType,
  });

  // Save to database (upsert)
  const [saved] = await db
    .insert(applicationAiAnalysisTable)
    .values({
      userId,
      jobId,
      readinessScore: result.readinessScore,
      recommendationType: result.recommendationType as RecommendationType,
      strengths: result.strengths,
      missingSkills: result.missingSkills,
      improvementAreas: result.improvementAreas,
      recommendations: result.recommendations,
      missingKeywords: result.missingKeywords,
      atsTips: result.atsTips,
    })
    .onConflictDoUpdate({
      target: [applicationAiAnalysisTable.userId, applicationAiAnalysisTable.jobId],
      set: {
        readinessScore: result.readinessScore,
        recommendationType: result.recommendationType as RecommendationType,
        strengths: result.strengths,
        missingSkills: result.missingSkills,
        improvementAreas: result.improvementAreas,
        recommendations: result.recommendations,
        missingKeywords: result.missingKeywords,
        atsTips: result.atsTips,
      },
    })
    .returning();

  res.json(saved);
});

// GET /ai-assistant/jobs/:jobId/cover-letter
router.get("/ai-assistant/jobs/:jobId/cover-letter", requireAuth, async (req, res): Promise<void> => {
  const userId = req.user!.userId;
  const jobId = parseInt(req.params["jobId"] as string);

  if (isNaN(jobId)) {
    res.status(400).json({ error: "Invalid job ID" });
    return;
  }

  const [letter] = await db
    .select()
    .from(generatedCoverLettersTable)
    .where(
      and(
        eq(generatedCoverLettersTable.userId, userId),
        eq(generatedCoverLettersTable.jobId, jobId)
      )
    )
    .orderBy(sql`${generatedCoverLettersTable.version} DESC`)
    .limit(1);

  if (!letter) {
    res.status(404).json({ error: "Cover letter not found. Generate it first." });
    return;
  }

  res.json(letter);
});

// POST /ai-assistant/jobs/:jobId/cover-letter
router.post("/ai-assistant/jobs/:jobId/cover-letter", requireAuth, async (req, res): Promise<void> => {
  const userId = req.user!.userId;
  const jobId = parseInt(req.params["jobId"] as string);

  if (isNaN(jobId)) {
    res.status(400).json({ error: "Invalid job ID" });
    return;
  }

  // Get job details
  const [job] = await db.select().from(jobsTable).where(eq(jobsTable.id, jobId));
  if (!job) {
    res.status(404).json({ error: "Job not found" });
    return;
  }

  // Get user's resume analysis
  const [resumeAnalysis] = await db
    .select()
    .from(resumeAnalysesTable)
    .where(eq(resumeAnalysesTable.userId, userId));

  if (!resumeAnalysis) {
    res.status(404).json({ error: "Resume analysis not found. Please upload and analyze your resume first." });
    return;
  }

  // Get user's name from profile
  const [profile] = await db
    .select()
    .from(profilesTable)
    .where(eq(profilesTable.userId, userId));

  const userName = profile?.name ?? resumeAnalysis.name ?? "Applicant";

  // Generate cover letter
  const result = generateCoverLetter(resumeAnalysis, {
    jobTitle: job.jobTitle,
    description: job.description,
    companyName: job.companyName,
    location: job.location,
    employmentType: job.employmentType,
  }, userName);

  // Get latest version number
  const [latest] = await db
    .select({ version: generatedCoverLettersTable.version })
    .from(generatedCoverLettersTable)
    .where(
      and(
        eq(generatedCoverLettersTable.userId, userId),
        eq(generatedCoverLettersTable.jobId, jobId)
      )
    )
    .orderBy(sql`${generatedCoverLettersTable.version} DESC`)
    .limit(1);

  const newVersion = (latest?.version ?? 0) + 1;

  // Save to database
  const [saved] = await db
    .insert(generatedCoverLettersTable)
    .values({
      userId,
      jobId,
      content: result.content,
      version: newVersion,
    })
    .returning();

  res.json(saved);
});

// PUT /ai-assistant/jobs/:jobId/cover-letter
router.put("/ai-assistant/jobs/:jobId/cover-letter", requireAuth, async (req, res): Promise<void> => {
  const userId = req.user!.userId;
  const jobId = parseInt(req.params["jobId"] as string);
  const { editedContent } = req.body;

  if (isNaN(jobId)) {
    res.status(400).json({ error: "Invalid job ID" });
    return;
  }

  if (!editedContent) {
    res.status(400).json({ error: "Edited content is required" });
    return;
  }

  // Get latest cover letter
  const [existing] = await db
    .select()
    .from(generatedCoverLettersTable)
    .where(
      and(
        eq(generatedCoverLettersTable.userId, userId),
        eq(generatedCoverLettersTable.jobId, jobId)
      )
    )
    .orderBy(sql`${generatedCoverLettersTable.version} DESC`)
    .limit(1);

  if (!existing) {
    res.status(404).json({ error: "Cover letter not found" });
    return;
  }

  // Update edited content
  const [updated] = await db
    .update(generatedCoverLettersTable)
    .set({ editedContent })
    .where(eq(generatedCoverLettersTable.id, existing.id))
    .returning();

  res.json(updated);
});

// GET /ai-assistant/jobs/:jobId/interview-prep
router.get("/ai-assistant/jobs/:jobId/interview-prep", requireAuth, async (req, res): Promise<void> => {
  const userId = req.user!.userId;
  const jobId = parseInt(req.params["jobId"] as string);

  if (isNaN(jobId)) {
    res.status(400).json({ error: "Invalid job ID" });
    return;
  }

  const [prep] = await db
    .select()
    .from(interviewPreparationSetsTable)
    .where(
      and(
        eq(interviewPreparationSetsTable.userId, userId),
        eq(interviewPreparationSetsTable.jobId, jobId)
      )
    );

  if (!prep) {
    res.status(404).json({ error: "Interview prep not found. Generate it first." });
    return;
  }

  res.json(prep);
});

// POST /ai-assistant/jobs/:jobId/interview-prep
router.post("/ai-assistant/jobs/:jobId/interview-prep", requireAuth, async (req, res): Promise<void> => {
  const userId = req.user!.userId;
  const jobId = parseInt(req.params["jobId"] as string);

  if (isNaN(jobId)) {
    res.status(400).json({ error: "Invalid job ID" });
    return;
  }

  // Get job details
  const [job] = await db.select().from(jobsTable).where(eq(jobsTable.id, jobId));
  if (!job) {
    res.status(404).json({ error: "Job not found" });
    return;
  }

  // Get user's resume analysis
  const [resumeAnalysis] = await db
    .select()
    .from(resumeAnalysesTable)
    .where(eq(resumeAnalysesTable.userId, userId));

  if (!resumeAnalysis) {
    res.status(404).json({ error: "Resume analysis not found. Please upload and analyze your resume first." });
    return;
  }

  // Generate interview prep
  const result = generateInterviewPrep(resumeAnalysis, {
    jobTitle: job.jobTitle,
    description: job.description,
    companyName: job.companyName,
    location: job.location,
    employmentType: job.employmentType,
  });

  // Save to database (upsert)
  const [saved] = await db
    .insert(interviewPreparationSetsTable)
    .values({
      userId,
      jobId,
      technicalQuestions: result.technicalQuestions,
      behavioralQuestions: result.behavioralQuestions,
      hrQuestions: result.hrQuestions,
      topicsToRevise: result.topicsToRevise,
      keyConcepts: result.keyConcepts,
    })
    .onConflictDoUpdate({
      target: [interviewPreparationSetsTable.userId, interviewPreparationSetsTable.jobId],
      set: {
        technicalQuestions: result.technicalQuestions,
        behavioralQuestions: result.behavioralQuestions,
        hrQuestions: result.hrQuestions,
        topicsToRevise: result.topicsToRevise,
        keyConcepts: result.keyConcepts,
      },
    })
    .returning();

  res.json(saved);
});

// GET /ai-assistant/stats
router.get("/ai-assistant/stats", requireAuth, async (req, res): Promise<void> => {
  const userId = req.user!.userId;

  // Count analyses by recommendation type
  const stats = await db
    .select({
      recommendationType: applicationAiAnalysisTable.recommendationType,
      count: sql<number>`COUNT(*)`,
    })
    .from(applicationAiAnalysisTable)
    .where(eq(applicationAiAnalysisTable.userId, userId))
    .groupBy(applicationAiAnalysisTable.recommendationType);

  // Count total cover letters
  const [coverLetterResult] = await db
    .select({ count: sql<number>`COUNT(DISTINCT ${generatedCoverLettersTable.jobId})` })
    .from(generatedCoverLettersTable)
    .where(eq(generatedCoverLettersTable.userId, userId));

  // Count total analyses
  const [analysesResult] = await db
    .select({ count: sql<number>`COUNT(*)` })
    .from(applicationAiAnalysisTable)
    .where(eq(applicationAiAnalysisTable.userId, userId));

  let stronglyRecommended = 0;
  let recommendedAfterImprovements = 0;
  let notRecommended = 0;

  for (const row of stats) {
    if (row.recommendationType === "strongly_recommended") {
      stronglyRecommended = Number(row.count);
    } else if (row.recommendationType === "recommended_after_improvements") {
      recommendedAfterImprovements = Number(row.count);
    } else if (row.recommendationType === "not_recommended") {
      notRecommended = Number(row.count);
    }
  }

  res.json({
    analysesGenerated: Number(analysesResult?.count ?? 0),
    coverLettersCreated: Number(coverLetterResult?.count ?? 0),
    stronglyRecommended,
    recommendedAfterImprovements,
    notRecommended,
  });
});

export default router;
