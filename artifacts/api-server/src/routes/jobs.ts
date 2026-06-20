import { Router, type IRouter } from "express";
import { db, jobsTable, jobBookmarksTable, jobMatchesTable, resumeAnalysesTable } from "@workspace/db";
import type { JobMatch } from "@workspace/db";
import { eq, and, ilike, or, sql, desc, asc, count } from "drizzle-orm";
import { requireAuth } from "../lib/auth";
import { fetchAllJobs } from "../lib/jobFetcher";
import { computeMatch, type ResumeInput } from "../lib/matchingEngine";

const router: IRouter = Router();

// ─── Shared helpers ───────────────────────────────────────────────────────────

function formatMatch(m: JobMatch) {
  return {
    id: m.id,
    jobId: m.jobId,
    totalScore: m.totalScore,
    skillsScore: m.skillsScore,
    techScore: m.techScore,
    experienceScore: m.experienceScore,
    educationScore: m.educationScore,
    keywordScore: m.keywordScore,
    matchedSkills: (m.matchedSkills ?? []) as string[],
    matchedTech: (m.matchedTech ?? []) as string[],
    matchedKeywords: (m.matchedKeywords ?? []) as string[],
    missingSkills: (m.missingSkills ?? []) as string[],
    missingTech: (m.missingTech ?? []) as string[],
    missingKeywords: (m.missingKeywords ?? []) as string[],
    strengths: (m.strengths ?? []) as string[],
    weaknesses: (m.weaknesses ?? []) as string[],
    recommendations: (m.recommendations ?? []) as string[],
    calculatedAt: m.calculatedAt,
  };
}

const JOB_SELECT_FIELDS = (userId: number) => ({
  id: jobsTable.id,
  externalId: jobsTable.externalId,
  companyName: jobsTable.companyName,
  jobTitle: jobsTable.jobTitle,
  location: jobsTable.location,
  employmentType: jobsTable.employmentType,
  remoteStatus: jobsTable.remoteStatus,
  description: jobsTable.description,
  applyUrl: jobsTable.applyUrl,
  source: jobsTable.source,
  datePosted: jobsTable.datePosted,
  dateCollected: jobsTable.dateCollected,
  isBookmarked: sql<boolean>`EXISTS(
    SELECT 1 FROM job_bookmarks jb
    WHERE jb.job_id = ${jobsTable.id} AND jb.user_id = ${userId}
  )`,
});

async function computeOrCacheMatch(
  userId: number,
  jobId: number,
  forceRefresh = false
): Promise<JobMatch | null> {
  const [analysis] = await db
    .select()
    .from(resumeAnalysesTable)
    .where(eq(resumeAnalysesTable.userId, userId));

  if (!analysis) return null;

  if (!forceRefresh) {
    const [cached] = await db
      .select()
      .from(jobMatchesTable)
      .where(and(eq(jobMatchesTable.userId, userId), eq(jobMatchesTable.jobId, jobId)));

    if (
      cached &&
      cached.resumeVersion &&
      analysis.analyzedAt &&
      cached.resumeVersion.getTime() === analysis.analyzedAt.getTime()
    ) {
      return cached;
    }
  }

  const [job] = await db
    .select({ id: jobsTable.id, jobTitle: jobsTable.jobTitle, description: jobsTable.description })
    .from(jobsTable)
    .where(eq(jobsTable.id, jobId));

  if (!job) return null;

  const resumeInput: ResumeInput = {
    skills: (analysis.skills as string[]) ?? [],
    education: (analysis.education as Array<{ degree?: string; institution?: string; field?: string; year?: string }>) ?? [],
    experience: (analysis.experience as Array<{ title?: string; company?: string; bullets?: string[] }>) ?? [],
    extractedText: analysis.extractedText,
  };

  const r = computeMatch(resumeInput, { jobTitle: job.jobTitle, description: job.description });

  const vals = {
    userId, jobId,
    totalScore: r.totalScore,
    skillsScore: r.skillsScore,
    techScore: r.techScore,
    experienceScore: r.experienceScore,
    educationScore: r.educationScore,
    keywordScore: r.keywordScore,
    matchedSkills: r.matchedSkills,
    matchedTech: r.matchedTech,
    matchedKeywords: r.matchedKeywords,
    missingSkills: r.missingSkills,
    missingTech: r.missingTech,
    missingKeywords: r.missingKeywords,
    strengths: r.strengths,
    weaknesses: r.weaknesses,
    recommendations: r.recommendations,
    resumeVersion: analysis.analyzedAt ?? new Date(),
    calculatedAt: new Date(),
  };

  const [saved] = await db
    .insert(jobMatchesTable)
    .values(vals)
    .onConflictDoUpdate({
      target: [jobMatchesTable.userId, jobMatchesTable.jobId],
      set: {
        totalScore: vals.totalScore,
        skillsScore: vals.skillsScore,
        techScore: vals.techScore,
        experienceScore: vals.experienceScore,
        educationScore: vals.educationScore,
        keywordScore: vals.keywordScore,
        matchedSkills: vals.matchedSkills,
        matchedTech: vals.matchedTech,
        matchedKeywords: vals.matchedKeywords,
        missingSkills: vals.missingSkills,
        missingTech: vals.missingTech,
        missingKeywords: vals.missingKeywords,
        strengths: vals.strengths,
        weaknesses: vals.weaknesses,
        recommendations: vals.recommendations,
        resumeVersion: vals.resumeVersion,
        calculatedAt: vals.calculatedAt,
      },
    })
    .returning();

  return saved ?? null;
}

// ─── Routes ───────────────────────────────────────────────────────────────────

// GET /jobs — search, filter, paginate, optional sortBy=matchScore
router.get("/jobs", requireAuth, async (req, res): Promise<void> => {
  const userId = req.user!.userId;
  const keyword = req.query.keyword as string | undefined;
  const location = req.query.location as string | undefined;
  const remoteStatus = req.query.remoteStatus as string | undefined;
  const company = req.query.company as string | undefined;
  const source = req.query.source as string | undefined;
  const page = (req.query.page as string | undefined) ?? "1";
  const limit = (req.query.limit as string | undefined) ?? "20";
  const sortBy = (req.query.sortBy as string | undefined) ?? "dateCollected";
  const sortDir = (req.query.sortDir as string | undefined) ?? "desc";

  const pageNum = Math.max(1, parseInt(page) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit) || 20));
  const offset = (pageNum - 1) * limitNum;

  const conditions = [];
  if (keyword) {
    conditions.push(or(
      ilike(jobsTable.jobTitle, `%${keyword}%`),
      ilike(jobsTable.companyName, `%${keyword}%`),
      ilike(jobsTable.description, `%${keyword}%`)
    ));
  }
  if (location) conditions.push(ilike(jobsTable.location, `%${location}%`));
  if (remoteStatus) conditions.push(eq(jobsTable.remoteStatus, remoteStatus));
  if (company) conditions.push(ilike(jobsTable.companyName, `%${company}%`));
  if (source) conditions.push(eq(jobsTable.source, source));
  const where = conditions.length > 0 ? and(...conditions) : undefined;

  // Correlated subquery for match score — clean, no JOIN duplication
  const matchScoreExpr = sql<number | null>`(
    SELECT total_score FROM job_matches
    WHERE job_id = ${jobsTable.id} AND user_id = ${userId}
    LIMIT 1
  )`;

  const orderExpr =
    sortBy === "matchScore"
      ? sql`(SELECT total_score FROM job_matches WHERE job_id = ${jobsTable.id} AND user_id = ${userId} LIMIT 1) ${sql.raw(sortDir === "asc" ? "ASC NULLS LAST" : "DESC NULLS LAST")}`
      : sortDir === "asc"
      ? asc(jobsTable.dateCollected)
      : desc(jobsTable.dateCollected);

  const [jobs, [{ total }]] = await Promise.all([
    db
      .select({ ...JOB_SELECT_FIELDS(userId), matchScore: matchScoreExpr })
      .from(jobsTable)
      .where(where)
      .orderBy(orderExpr)
      .limit(limitNum)
      .offset(offset),
    db.select({ total: count() }).from(jobsTable).where(where),
  ]);

  res.json({ jobs, total: Number(total), page: pageNum, limit: limitNum, hasMore: offset + limitNum < Number(total) });
});

// GET /jobs/bookmarks — must be before /jobs/:id
router.get("/jobs/bookmarks", requireAuth, async (req, res): Promise<void> => {
  const userId = req.user!.userId;

  const jobs = await db
    .select({ ...JOB_SELECT_FIELDS(userId), matchScore: sql<number | null>`null` })
    .from(jobsTable)
    .innerJoin(jobBookmarksTable, eq(jobBookmarksTable.jobId, jobsTable.id))
    .where(eq(jobBookmarksTable.userId, userId))
    .orderBy(desc(jobBookmarksTable.bookmarkedAt));

  res.json({ jobs });
});

// POST /jobs/fetch — must be before /jobs/:id
router.post("/jobs/fetch", requireAuth, async (req, res): Promise<void> => {
  try {
    const { jobs: fetchedJobs, errors } = await fetchAllJobs();
    let added = 0;
    for (const job of fetchedJobs) {
      await db
        .insert(jobsTable)
        .values({
          externalId: job.externalId,
          companyName: job.companyName,
          jobTitle: job.jobTitle,
          location: job.location,
          employmentType: job.employmentType,
          remoteStatus: job.remoteStatus,
          description: job.description,
          applyUrl: job.applyUrl,
          source: job.source,
          datePosted: job.datePosted,
          dateCollected: new Date(),
        })
        .onConflictDoUpdate({
          target: jobsTable.externalId,
          set: {
            jobTitle: job.jobTitle,
            location: job.location,
            employmentType: job.employmentType,
            remoteStatus: job.remoteStatus,
            description: job.description,
            applyUrl: job.applyUrl,
            datePosted: job.datePosted,
            dateCollected: new Date(),
          },
        });
      added++;
    }
    res.json({ fetched: fetchedJobs.length, added, updated: 0, errors });
  } catch (err) {
    req.log?.error(err, "Job fetch failed");
    res.status(500).json({ error: "Failed to fetch jobs" });
  }
});

// GET /jobs/matches — all user matches sorted by score — must be before /jobs/:id
router.get("/jobs/matches", requireAuth, async (req, res): Promise<void> => {
  const userId = req.user!.userId;
  const sortDir = (req.query.sortDir as string | undefined) ?? "desc";
  const pageNum = Math.max(1, parseInt((req.query.page as string) ?? "1") || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt((req.query.limit as string) ?? "20") || 20));
  const offset = (pageNum - 1) * limitNum;

  const orderFn = sortDir === "asc" ? asc : desc;

  const [matches, [{ total }]] = await Promise.all([
    db
      .select({
        id: jobMatchesTable.id,
        jobId: jobMatchesTable.jobId,
        totalScore: jobMatchesTable.totalScore,
        skillsScore: jobMatchesTable.skillsScore,
        techScore: jobMatchesTable.techScore,
        experienceScore: jobMatchesTable.experienceScore,
        educationScore: jobMatchesTable.educationScore,
        keywordScore: jobMatchesTable.keywordScore,
        matchedSkills: jobMatchesTable.matchedSkills,
        matchedTech: jobMatchesTable.matchedTech,
        matchedKeywords: jobMatchesTable.matchedKeywords,
        missingSkills: jobMatchesTable.missingSkills,
        missingTech: jobMatchesTable.missingTech,
        missingKeywords: jobMatchesTable.missingKeywords,
        strengths: jobMatchesTable.strengths,
        weaknesses: jobMatchesTable.weaknesses,
        recommendations: jobMatchesTable.recommendations,
        calculatedAt: jobMatchesTable.calculatedAt,
        job: {
          id: jobsTable.id,
          externalId: jobsTable.externalId,
          companyName: jobsTable.companyName,
          jobTitle: jobsTable.jobTitle,
          location: jobsTable.location,
          employmentType: jobsTable.employmentType,
          remoteStatus: jobsTable.remoteStatus,
          description: jobsTable.description,
          applyUrl: jobsTable.applyUrl,
          source: jobsTable.source,
          datePosted: jobsTable.datePosted,
          dateCollected: jobsTable.dateCollected,
          isBookmarked: sql<boolean>`EXISTS(
            SELECT 1 FROM job_bookmarks jb
            WHERE jb.job_id = ${jobsTable.id} AND jb.user_id = ${userId}
          )`,
          matchScore: jobMatchesTable.totalScore,
        },
      })
      .from(jobMatchesTable)
      .innerJoin(jobsTable, eq(jobMatchesTable.jobId, jobsTable.id))
      .where(eq(jobMatchesTable.userId, userId))
      .orderBy(orderFn(jobMatchesTable.totalScore))
      .limit(limitNum)
      .offset(offset),
    db
      .select({ total: count() })
      .from(jobMatchesTable)
      .where(eq(jobMatchesTable.userId, userId)),
  ]);

  res.json({
    matches: matches.map((m) => ({
      ...formatMatch(m as unknown as JobMatch),
      job: m.job,
    })),
    total: Number(total),
    page: pageNum,
    limit: limitNum,
    hasMore: offset + limitNum < Number(total),
  });
});

// GET /jobs/matches/summary — tier counts — must be before /jobs/:id
router.get("/jobs/matches/summary", requireAuth, async (req, res): Promise<void> => {
  const userId = req.user!.userId;

  const [result] = await db
    .select({
      total: count(),
      top: sql<string>`COUNT(*) FILTER (WHERE total_score >= 80)`,
      medium: sql<string>`COUNT(*) FILTER (WHERE total_score >= 50 AND total_score < 80)`,
      low: sql<string>`COUNT(*) FILTER (WHERE total_score < 50)`,
      averageScore: sql<string>`COALESCE(ROUND(AVG(total_score)), 0)`,
    })
    .from(jobMatchesTable)
    .where(eq(jobMatchesTable.userId, userId));

  res.json({
    top: Number(result?.top ?? 0),
    medium: Number(result?.medium ?? 0),
    low: Number(result?.low ?? 0),
    total: Number(result?.total ?? 0),
    averageScore: Number(result?.averageScore ?? 0),
  });
});

// POST /jobs/match-all — compute matches for all jobs (cached) — must be before /jobs/:id
router.post("/jobs/match-all", requireAuth, async (req, res): Promise<void> => {
  const userId = req.user!.userId;

  const [analysis] = await db
    .select()
    .from(resumeAnalysesTable)
    .where(eq(resumeAnalysesTable.userId, userId));

  if (!analysis) {
    res.status(400).json({ error: "No resume analysis found. Please analyze your resume first." });
    return;
  }

  const resumeInput: ResumeInput = {
    skills: (analysis.skills as string[]) ?? [],
    education: (analysis.education as Array<{ degree?: string; institution?: string; field?: string; year?: string }>) ?? [],
    experience: (analysis.experience as Array<{ title?: string; company?: string; bullets?: string[] }>) ?? [],
    extractedText: analysis.extractedText,
  };

  // Fetch up to 500 most recent jobs
  const allJobs = await db
    .select({ id: jobsTable.id, jobTitle: jobsTable.jobTitle, description: jobsTable.description })
    .from(jobsTable)
    .orderBy(desc(jobsTable.dateCollected))
    .limit(500);

  // Load existing cache map (jobId → resumeVersion timestamp)
  const existingMatches = await db
    .select({ jobId: jobMatchesTable.jobId, resumeVersion: jobMatchesTable.resumeVersion })
    .from(jobMatchesTable)
    .where(eq(jobMatchesTable.userId, userId));

  const cacheMap = new Map(existingMatches.map((m) => [m.jobId, m.resumeVersion?.getTime() ?? 0]));
  const analysisTs = analysis.analyzedAt?.getTime() ?? 0;

  let matched = 0;
  let skipped = 0;
  const errors: string[] = [];

  for (const job of allJobs) {
    try {
      if (cacheMap.get(job.id) === analysisTs) {
        skipped++;
        continue;
      }

      const r = computeMatch(resumeInput, { jobTitle: job.jobTitle, description: job.description });
      const vals = {
        userId, jobId: job.id,
        totalScore: r.totalScore,
        skillsScore: r.skillsScore,
        techScore: r.techScore,
        experienceScore: r.experienceScore,
        educationScore: r.educationScore,
        keywordScore: r.keywordScore,
        matchedSkills: r.matchedSkills,
        matchedTech: r.matchedTech,
        matchedKeywords: r.matchedKeywords,
        missingSkills: r.missingSkills,
        missingTech: r.missingTech,
        missingKeywords: r.missingKeywords,
        strengths: r.strengths,
        weaknesses: r.weaknesses,
        recommendations: r.recommendations,
        resumeVersion: analysis.analyzedAt ?? new Date(),
        calculatedAt: new Date(),
      };

      await db
        .insert(jobMatchesTable)
        .values(vals)
        .onConflictDoUpdate({
          target: [jobMatchesTable.userId, jobMatchesTable.jobId],
          set: {
            totalScore: vals.totalScore, skillsScore: vals.skillsScore,
            techScore: vals.techScore, experienceScore: vals.experienceScore,
            educationScore: vals.educationScore, keywordScore: vals.keywordScore,
            matchedSkills: vals.matchedSkills, matchedTech: vals.matchedTech,
            matchedKeywords: vals.matchedKeywords, missingSkills: vals.missingSkills,
            missingTech: vals.missingTech, missingKeywords: vals.missingKeywords,
            strengths: vals.strengths, weaknesses: vals.weaknesses,
            recommendations: vals.recommendations, resumeVersion: vals.resumeVersion,
            calculatedAt: vals.calculatedAt,
          },
        });

      matched++;
    } catch (err) {
      errors.push(`Job ${job.id}: ${String(err)}`);
    }
  }

  res.json({ matched, skipped, errors });
});

// GET /jobs/:id
router.get("/jobs/:id", requireAuth, async (req, res): Promise<void> => {
  const userId = req.user!.userId;
  const id = parseInt(req.params["id"] as string);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid job ID" }); return; }

  const matchScoreExpr = sql<number | null>`(
    SELECT total_score FROM job_matches
    WHERE job_id = ${jobsTable.id} AND user_id = ${userId}
    LIMIT 1
  )`;

  const [job] = await db
    .select({ ...JOB_SELECT_FIELDS(userId), matchScore: matchScoreExpr })
    .from(jobsTable)
    .where(eq(jobsTable.id, id));

  if (!job) { res.status(404).json({ error: "Job not found" }); return; }
  res.json(job);
});

// GET /jobs/:id/match — get cached match (or null)
router.get("/jobs/:id/match", requireAuth, async (req, res): Promise<void> => {
  const userId = req.user!.userId;
  const jobId = parseInt(req.params["id"] as string);
  if (isNaN(jobId)) { res.status(400).json({ error: "Invalid job ID" }); return; }

  const [cached] = await db
    .select()
    .from(jobMatchesTable)
    .where(and(eq(jobMatchesTable.userId, userId), eq(jobMatchesTable.jobId, jobId)));

  if (!cached) { res.json(null); return; }

  const [job] = await db
    .select({
      ...JOB_SELECT_FIELDS(userId),
      matchScore: sql<number | null>`${cached.totalScore}`,
    })
    .from(jobsTable)
    .where(eq(jobsTable.id, jobId));

  if (!job) { res.status(404).json({ error: "Job not found" }); return; }
  res.json({ ...formatMatch(cached), job });
});

// POST /jobs/:id/match — compute (or refresh) match for a single job
router.post("/jobs/:id/match", requireAuth, async (req, res): Promise<void> => {
  const userId = req.user!.userId;
  const jobId = parseInt(req.params["id"] as string);
  if (isNaN(jobId)) { res.status(400).json({ error: "Invalid job ID" }); return; }

  const match = await computeOrCacheMatch(userId, jobId);
  if (!match) { res.status(404).json({ error: "Job or resume analysis not found" }); return; }

  const [job] = await db
    .select({
      ...JOB_SELECT_FIELDS(userId),
      matchScore: sql<number | null>`${match.totalScore}`,
    })
    .from(jobsTable)
    .where(eq(jobsTable.id, jobId));

  if (!job) { res.status(404).json({ error: "Job not found" }); return; }
  res.json({ ...formatMatch(match), job });
});

// POST /jobs/:id/bookmark
router.post("/jobs/:id/bookmark", requireAuth, async (req, res): Promise<void> => {
  const userId = req.user!.userId;
  const jobId = parseInt(req.params["id"] as string);
  if (isNaN(jobId)) { res.status(400).json({ error: "Invalid job ID" }); return; }

  const [job] = await db.select({ id: jobsTable.id }).from(jobsTable).where(eq(jobsTable.id, jobId));
  if (!job) { res.status(404).json({ error: "Job not found" }); return; }

  await db.insert(jobBookmarksTable).values({ userId, jobId }).onConflictDoNothing();
  res.json({ bookmarked: true });
});

// DELETE /jobs/:id/bookmark
router.delete("/jobs/:id/bookmark", requireAuth, async (req, res): Promise<void> => {
  const userId = req.user!.userId;
  const jobId = parseInt(req.params["id"] as string);
  if (isNaN(jobId)) { res.status(400).json({ error: "Invalid job ID" }); return; }

  await db
    .delete(jobBookmarksTable)
    .where(and(eq(jobBookmarksTable.userId, userId), eq(jobBookmarksTable.jobId, jobId)));

  res.json({ bookmarked: false });
});

export default router;
