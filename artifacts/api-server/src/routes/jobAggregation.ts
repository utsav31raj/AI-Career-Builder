import { Router, type IRouter } from "express";
import { db, profilesTable, resumeAnalysesTable, aggregatedJobsTable, bookmarkedJobsTable, savedSearchesTable, notificationPreferencesTable, jobSourceSyncLogsTable } from "@workspace/db";
import { eq, and, or, ilike, sql, desc, asc, count, inArray, gte, lte, isNotNull } from "drizzle-orm";
import { requireAuth } from "../lib/auth";
import { aggregateJobs, filterJobsByQuery, sortJobsByDate, sortJobsBySalary } from "../lib/aggregationEngine";
import { computeJobRanking, rankJobs, categorizeJobs, extractUserProfileData, type UserProfileData } from "../lib/jobRankingEngine";
import type { JobSource, EmploymentType, ExperienceLevel, PriorityTag } from "@workspace/db";
import { providerRegistry } from "../lib/jobProviders";

const router: IRouter = Router();

// ─── Types ───────────────────────────────────────────────────────────────────

interface AggregateQueryParams {
  keywords?: string;
  location?: string;
  sources?: string;
  employmentTypes?: string;
  experienceLevels?: string;
  remoteOnly?: string;
  salaryMin?: string;
  salaryMax?: string;
  skills?: string;
  page?: string;
  limit?: string;
  sortBy?: string;
}

// ─── Helper: Get User Profile Data ────────────────────────────────────────────

async function getUserProfileData(userId: number): Promise<UserProfileData> {
  const [profile] = await db
    .select()
    .from(profilesTable)
    .where(eq(profilesTable.userId, userId));

  const [resumeAnalysis] = await db
    .select()
    .from(resumeAnalysesTable)
    .where(eq(resumeAnalysesTable.userId, userId));

  return extractUserProfileData(profile, resumeAnalysis);
}

// ─── GET /jobs/aggregate — Aggregate jobs from all providers ──────────────────

router.get("/jobs/aggregate", requireAuth, async (req, res): Promise<void> => {
  const userId = req.user!.userId;
  const params = req.query as AggregateQueryParams;

  const sources = params.sources?.split(",").filter(Boolean) as JobSource[] | undefined;
  const employmentTypes = params.employmentTypes?.split(",").filter(Boolean) as EmploymentType[] | undefined;
  const experienceLevels = params.experienceLevels?.split(",").filter(Boolean) as ExperienceLevel[] | undefined;

  const query = {
    keywords: params.keywords,
    location: params.location,
    sources,
    employmentTypes,
    experienceLevels,
    remoteOnly: params.remoteOnly === "true",
    salaryMin: params.salaryMin ? parseInt(params.salaryMin) : undefined,
    salaryMax: params.salaryMax ? parseInt(params.salaryMax) : undefined,
    skills: params.skills?.split(",").filter(Boolean),
    limit: Math.min(100, Math.max(1, parseInt(params.limit || "50"))),
  };

  try {
    const result = await aggregateJobs(query, sources);

    // Rank jobs by user profile
    const userProfile = await getUserProfileData(userId);
    const rankedJobs = rankJobs(result.jobs, userProfile);

    // Apply sorting
    const sortBy = params.sortBy || "relevance";
    let sortedJobs = rankedJobs;
    if (sortBy === "date") {
      sortedJobs = sortedJobs.sort((a, b) => {
        const aDate = a.job.postedDate?.getTime() || 0;
        const bDate = b.job.postedDate?.getTime() || 0;
        return bDate - aDate;
      });
    } else if (sortBy === "salary") {
      sortedJobs = sortedJobs.sort((a, b) => {
        const aSalary = a.job.salaryMax || a.job.salaryMin || 0;
        const bSalary = b.job.salaryMax || b.job.salaryMin || 0;
        return bSalary - aSalary;
      });
    }

    // Pagination
    const page = Math.max(1, parseInt(params.page || "1"));
    const limit = Math.min(100, Math.max(1, parseInt(params.limit || "50")));
    const offset = (page - 1) * limit;
    const paginated = sortedJobs.slice(offset, offset + limit);

    res.json({
      jobs: paginated.map((r) => ({
        ...r.job,
        matchScore: r.ranking.matchScore,
        recommendationCategory: r.ranking.recommendationCategory,
        strengths: r.ranking.strengths,
        missingSkills: r.ranking.missingSkills,
        explanation: r.ranking.explanation,
      })),
      total: result.deduplicatedCount,
      page,
      limit,
      hasMore: offset + limit < result.deduplicatedCount,
      sources: Object.fromEntries(result.sources),
    });
  } catch (err) {
    req.log?.error(err, "Job aggregation failed");
    res.status(500).json({ error: "Failed to aggregate jobs" });
  }
});

// ─── GET /jobs/recommendations — Personalized job recommendations ──────────────

router.get("/jobs/recommendations", requireAuth, async (req, res): Promise<void> => {
  const userId = req.user!.userId;
  const limit = Math.min(50, Math.max(1, parseInt((req.query.limit as string) || "20")));

  try {
    const result = await aggregateJobs({ limit: 100 });
    const userProfile = await getUserProfileData(userId);
    const rankedJobs = rankJobs(result.jobs, userProfile);
    const categorized = categorizeJobs(rankedJobs);

    res.json({
      recommended: rankedJobs.slice(0, limit).map((r) => ({
        ...r.job,
        matchScore: r.ranking.matchScore,
        recommendationCategory: r.ranking.recommendationCategory,
        explanation: r.ranking.explanation,
      })),
      applyImmediately: categorized.applyImmediately.slice(0, limit).map((r) => ({
        ...r.job,
        matchScore: r.ranking.matchScore,
        explanation: r.ranking.explanation,
      })),
      goodFit: categorized.goodFit.slice(0, limit).map((r) => ({
        ...r.job,
        matchScore: r.ranking.matchScore,
        explanation: r.ranking.explanation,
      })),
    });
  } catch (err) {
    req.log?.error(err, "Failed to get recommendations");
    res.status(500).json({ error: "Failed to generate recommendations" });
  }
});

// ─── GET /jobs/trending — Trending jobs ───────────────────────────────────────

router.get("/jobs/trending", requireAuth, async (req, res): Promise<void> => {
  const limit = Math.min(50, Math.max(1, parseInt((req.query.limit as string) || "20")));

  try {
    const result = await aggregateJobs({ limit: 100 });
    // Sort by recent and highest salary as proxy for "trending"
    const trending = result.jobs
      .filter((j) => j.postedDate && j.postedDate > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000))
      .sort((a, b) => {
        const aSalary = a.salaryMax || a.salaryMin || 0;
        const bSalary = b.salaryMax || b.salaryMin || 0;
        return bSalary - aSalary;
      })
      .slice(0, limit);

    res.json({ jobs: trending });
  } catch (err) {
    req.log?.error(err, "Failed to get trending jobs");
    res.status(500).json({ error: "Failed to get trending jobs" });
  }
});

// ─── GET /jobs/new — New jobs detection ──────────────────────────────────────

router.get("/jobs/new", requireAuth, async (req, res): Promise<void> => {
  const since = req.query.since as string | undefined;
  const limit = Math.min(100, Math.max(1, parseInt((req.query.limit as string) || "50")));

  try {
    const result = await aggregateJobs({ limit: 200 });
    const cutoff = since ? new Date(since) : new Date(Date.now() - 24 * 60 * 60 * 1000);

    const newJobs = result.jobs
      .filter((j) => j.postedDate && j.postedDate > cutoff)
      .sort((a, b) => {
        const aDate = a.postedDate?.getTime() || 0;
        const bDate = b.postedDate?.getTime() || 0;
        return bDate - aDate;
      })
      .slice(0, limit);

    res.json({
      jobs: newJobs,
      total: newJobs.length,
      since: cutoff.toISOString(),
    });
  } catch (err) {
    req.log?.error(err, "Failed to get new jobs");
    res.status(500).json({ error: "Failed to get new jobs" });
  }
});

// ─── GET /jobs/feed — Personalized feed sections ───────────────────────────────

router.get("/jobs/feed", requireAuth, async (req, res): Promise<void> => {
  const userId = req.user!.userId;

  try {
    const result = await aggregateJobs({ limit: 200 });
    const userProfile = await getUserProfileData(userId);
    const rankedJobs = rankJobs(result.jobs, userProfile);
    const categorized = categorizeJobs(rankedJobs);

    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const dayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

    const newJobs = result.jobs.filter((j) => j.postedDate && j.postedDate > dayAgo);
    const weekJobs = result.jobs.filter((j) => j.postedDate && j.postedDate > weekAgo);
    const remoteJobs = result.jobs.filter((j) => j.remote);
    const internJobs = result.jobs.filter((j) => j.employmentType === "internship");

    res.json({
      sections: [
        {
          id: "recommended",
          title: "Recommended For You",
          description: "Jobs matched to your skills and experience",
          jobs: rankedJobs.slice(0, 10).map((r) => ({ ...r.job, matchScore: r.ranking.matchScore })),
          totalCount: rankedJobs.length,
        },
        {
          id: "apply_immediately",
          title: "Apply Immediately",
          description: "High-match jobs you should apply for right now",
          jobs: categorized.applyImmediately.slice(0, 10).map((r) => ({ ...r.job, matchScore: r.ranking.matchScore })),
          totalCount: categorized.applyImmediately.length,
        },
        {
          id: "new_jobs",
          title: "New Jobs Today",
          description: "Jobs posted in the last 24 hours",
          jobs: newJobs.slice(0, 10),
          totalCount: newJobs.length,
        },
        {
          id: "remote",
          title: "Remote Opportunities",
          description: "Work from anywhere",
          jobs: remoteJobs.slice(0, 10),
          totalCount: remoteJobs.length,
        },
        {
          id: "internships",
          title: "Internship Opportunities",
          description: "Intern positions for students and early career",
          jobs: internJobs.slice(0, 10),
          totalCount: internJobs.length,
        },
        {
          id: "high_salary",
          title: "Top-Paying Positions",
          description: "Jobs with competitive compensation",
          jobs: result.jobs
            .filter((j) => j.salaryMax && j.salaryMax >= 150000)
            .sort((a, b) => (b.salaryMax || 0) - (a.salaryMax || 0))
            .slice(0, 10),
          totalCount: result.jobs.filter((j) => j.salaryMax && j.salaryMax >= 150000).length,
        },
      ],
      stats: {
        totalJobs: result.deduplicatedCount,
        newToday: newJobs.length,
        newThisWeek: weekJobs.length,
        bySource: Object.fromEntries(result.sources),
      },
    });
  } catch (err) {
    req.log?.error(err, "Failed to generate feed");
    res.status(500).json({ error: "Failed to generate job feed" });
  }
});

// ─── Bookmarks (using new bookmarked_jobs table) ──────────────────────────────

// GET /jobs/aggregated/bookmarks — Get all user bookmarks (enhanced)
router.get("/jobs/aggregated/bookmarks", requireAuth, async (req, res): Promise<void> => {
  const userId = req.user!.userId;

  const bookmarks = await db
    .select({
      id: bookmarkedJobsTable.id,
      notes: bookmarkedJobsTable.notes,
      priorityTag: bookmarkedJobsTable.priorityTag,
      applyLater: bookmarkedJobsTable.applyLater,
      bookmarkedAt: bookmarkedJobsTable.bookmarkedAt,
      job: {
        id: aggregatedJobsTable.id,
        externalId: aggregatedJobsTable.externalId,
        source: aggregatedJobsTable.source,
        company: aggregatedJobsTable.company,
        companyLogo: aggregatedJobsTable.companyLogo,
        title: aggregatedJobsTable.title,
        description: aggregatedJobsTable.description,
        location: aggregatedJobsTable.location,
        remote: aggregatedJobsTable.remote,
        employmentType: aggregatedJobsTable.employmentType,
        experienceLevel: aggregatedJobsTable.experienceLevel,
        salaryMin: aggregatedJobsTable.salaryMin,
        salaryMax: aggregatedJobsTable.salaryMax,
        skills: aggregatedJobsTable.skills,
        technologies: aggregatedJobsTable.technologies,
        benefits: aggregatedJobsTable.benefits,
        postedDate: aggregatedJobsTable.postedDate,
        applicationUrl: aggregatedJobsTable.applicationUrl,
        companyWebsite: aggregatedJobsTable.companyWebsite,
        isNew: aggregatedJobsTable.isNew,
      },
    })
    .from(bookmarkedJobsTable)
    .innerJoin(aggregatedJobsTable, eq(bookmarkedJobsTable.aggregatedJobId, aggregatedJobsTable.id))
    .where(eq(bookmarkedJobsTable.userId, userId))
    .orderBy(desc(bookmarkedJobsTable.bookmarkedAt));

  res.json({ bookmarks });
});

// POST /jobs/aggregated/bookmarks — Create bookmark
router.post("/jobs/aggregated/bookmarks", requireAuth, async (req, res): Promise<void> => {
  const userId = req.user!.userId;
  const body = req.body as {
    aggregatedJobId: number;
    notes?: string;
    priorityTag?: string;
    applyLater?: boolean;
  };
  const { aggregatedJobId, notes, applyLater } = body;
  const priorityTag = body.priorityTag as "high" | "medium" | "low" | undefined;

  if (!aggregatedJobId) {
    res.status(400).json({ error: "aggregatedJobId is required" });
    return;
  }

  // For now, since we don't persist aggregated jobs, create a placeholder
  // In production, you'd insert the job into aggregated_jobs first
  const [existing] = await db
    .select()
    .from(aggregatedJobsTable)
    .where(eq(aggregatedJobsTable.id, aggregatedJobId));

  let jobId = aggregatedJobId;
  if (!existing) {
    // Job doesn't exist in DB - in real implementation, insert it
    // For now, return error
    res.status(404).json({ error: "Job not found. Please aggregate jobs first." });
    return;
  }

  try {
    const validPriorityTags = ["high", "medium", "low"] as const;
    const normalizedPriority = priorityTag && validPriorityTags.includes(priorityTag as typeof validPriorityTags[number])
      ? (priorityTag as "high" | "medium" | "low")
      : null;

    const insertValue: typeof bookmarkedJobsTable.$inferInsert = {
      userId,
      aggregatedJobId: jobId,
      notes: notes ?? null,
      priorityTag: normalizedPriority,
      applyLater: applyLater ?? false,
    };

    const [bookmark] = await db
      .insert(bookmarkedJobsTable)
      .values(insertValue)
      .onConflictDoUpdate({
        target: [bookmarkedJobsTable.userId, bookmarkedJobsTable.aggregatedJobId],
        set: {
          notes: notes ?? sql`notes`,
          priorityTag: normalizedPriority ?? sql`priority_tag`,
          applyLater: applyLater ?? sql`apply_later`,
        },
      })
      .returning();

    res.json({ bookmark, bookmarked: true });
  } catch (err) {
    req.log?.error(err, "Failed to create bookmark");
    res.status(500).json({ error: "Failed to bookmark job" });
  }
});

// DELETE /jobs/aggregated/bookmarks/:id — Remove bookmark
router.delete("/jobs/aggregated/bookmarks/:id", requireAuth, async (req, res): Promise<void> => {
  const userId = req.user!.userId;
  const bookmarkId = parseInt(req.params["id"] as string);

  if (isNaN(bookmarkId)) {
    res.status(400).json({ error: "Invalid bookmark ID" });
    return;
  }

  await db
    .delete(bookmarkedJobsTable)
    .where(and(eq(bookmarkedJobsTable.id, bookmarkId), eq(bookmarkedJobsTable.userId, userId)));

  res.json({ bookmarked: false });
});

// ─── Saved Searches ────────────────────────────────────────────────────────────

// GET /jobs/saved-searches
router.get("/jobs/saved-searches", requireAuth, async (req, res): Promise<void> => {
  const userId = req.user!.userId;

  const searches = await db
    .select()
    .from(savedSearchesTable)
    .where(eq(savedSearchesTable.userId, userId))
    .orderBy(desc(savedSearchesTable.createdAt));

  res.json({ searches });
});

// POST /jobs/saved-searches
router.post("/jobs/saved-searches", requireAuth, async (req, res): Promise<void> => {
  const userId = req.user!.userId;
  const { name, keywords, locations, sources, employmentTypes, experienceLevels, remoteOnly, salaryMin, salaryMax, skills } = req.body;

  if (!name) {
    res.status(400).json({ error: "Search name is required" });
    return;
  }

  const [search] = await db
    .insert(savedSearchesTable)
    .values({
      userId,
      name,
      keywords,
      locations: locations || [],
      sources: sources || [],
      employmentTypes: employmentTypes || [],
      experienceLevels: experienceLevels || [],
      remoteOnly: remoteOnly ?? false,
      salaryMin,
      salaryMax,
      skills: skills || [],
    })
    .returning();

  res.json({ search });
});

// PUT /jobs/saved-searches/:id
router.put("/jobs/saved-searches/:id", requireAuth, async (req, res): Promise<void> => {
  const userId = req.user!.userId;
  const searchId = parseInt(req.params["id"] as string);
  const { name, keywords, locations, sources, employmentTypes, experienceLevels, remoteOnly, salaryMin, salaryMax, skills } = req.body;

  if (isNaN(searchId)) {
    res.status(400).json({ error: "Invalid search ID" });
    return;
  }

  const [existing] = await db
    .select()
    .from(savedSearchesTable)
    .where(and(eq(savedSearchesTable.id, searchId), eq(savedSearchesTable.userId, userId)));

  if (!existing) {
    res.status(404).json({ error: "Saved search not found" });
    return;
  }

  const [updated] = await db
    .update(savedSearchesTable)
    .set({
      name: name ?? existing.name,
      keywords: keywords ?? existing.keywords,
      locations: locations ?? existing.locations,
      sources: sources ?? existing.sources,
      employmentTypes: employmentTypes ?? existing.employmentTypes,
      experienceLevels: experienceLevels ?? existing.experienceLevels,
      remoteOnly: remoteOnly ?? existing.remoteOnly,
      salaryMin: salaryMin ?? existing.salaryMin,
      salaryMax: salaryMax ?? existing.salaryMax,
      skills: skills ?? existing.skills,
      updatedAt: new Date(),
    })
    .where(eq(savedSearchesTable.id, searchId))
    .returning();

  res.json({ search: updated });
});

// DELETE /jobs/saved-searches/:id
router.delete("/jobs/saved-searches/:id", requireAuth, async (req, res): Promise<void> => {
  const userId = req.user!.userId;
  const searchId = parseInt(req.params["id"] as string);

  if (isNaN(searchId)) {
    res.status(400).json({ error: "Invalid search ID" });
    return;
  }

  await db
    .delete(savedSearchesTable)
    .where(and(eq(savedSearchesTable.id, searchId), eq(savedSearchesTable.userId, userId)));

  res.json({ deleted: true });
});

// POST /jobs/saved-searches/:id/run — Re-run a saved search
router.post("/jobs/saved-searches/:id/run", requireAuth, async (req, res): Promise<void> => {
  const userId = req.user!.userId;
  const searchId = parseInt(req.params["id"] as string);

  if (isNaN(searchId)) {
    res.status(400).json({ error: "Invalid search ID" });
    return;
  }

  const [savedSearch] = await db
    .select()
    .from(savedSearchesTable)
    .where(and(eq(savedSearchesTable.id, searchId), eq(savedSearchesTable.userId, userId)));

  if (!savedSearch) {
    res.status(404).json({ error: "Saved search not found" });
    return;
  }

  // Run the search
  const query = {
    keywords: savedSearch.keywords || undefined,
    location: savedSearch.locations?.[0],
    sources: savedSearch.sources as JobSource[] | undefined,
    employmentTypes: savedSearch.employmentTypes as EmploymentType[] | undefined,
    experienceLevels: savedSearch.experienceLevels as ExperienceLevel[] | undefined,
    remoteOnly: savedSearch.remoteOnly || false,
    salaryMin: savedSearch.salaryMin || undefined,
    salaryMax: savedSearch.salaryMax || undefined,
    skills: savedSearch.skills || undefined,
    limit: 50,
  };

  try {
    const result = await aggregateJobs(query, query.sources);

    // Update last run time
    await db
      .update(savedSearchesTable)
      .set({ lastRunAt: new Date() })
      .where(eq(savedSearchesTable.id, searchId));

    const userProfile = await getUserProfileData(userId);
    const rankedJobs = rankJobs(result.jobs, userProfile);

    res.json({
      jobs: rankedJobs.slice(0, 50).map((r) => ({
        ...r.job,
        matchScore: r.ranking.matchScore,
        recommendationCategory: r.ranking.recommendationCategory,
      })),
      total: result.deduplicatedCount,
      lastRunAt: new Date().toISOString(),
    });
  } catch (err) {
    req.log?.error(err, "Failed to run saved search");
    res.status(500).json({ error: "Failed to run saved search" });
  }
});

// ─── Notification Preferences ─────────────────────────────────────────────────

// GET /jobs/notification-preferences
router.get("/jobs/notification-preferences", requireAuth, async (req, res): Promise<void> => {
  const userId = req.user!.userId;

  const [prefs] = await db
    .select()
    .from(notificationPreferencesTable)
    .where(eq(notificationPreferencesTable.userId, userId));

  if (!prefs) {
    // Return defaults
    res.json({
      newMatchingJobs: true,
      highMatchJobs: true,
      savedSearchUpdates: true,
      emailNotifications: false,
      pushNotifications: false,
    });
    return;
  }

  res.json(prefs);
});

// PUT /jobs/notification-preferences
router.put("/jobs/notification-preferences", requireAuth, async (req, res): Promise<void> => {
  const userId = req.user!.userId;
  const { newMatchingJobs, highMatchJobs, savedSearchUpdates, emailNotifications, pushNotifications } = req.body;

  const [prefs] = await db
    .insert(notificationPreferencesTable)
    .values({
      userId,
      newMatchingJobs: newMatchingJobs ?? true,
      highMatchJobs: highMatchJobs ?? true,
      savedSearchUpdates: savedSearchUpdates ?? true,
      emailNotifications: emailNotifications ?? false,
      pushNotifications: pushNotifications ?? false,
    })
    .onConflictDoUpdate({
      target: notificationPreferencesTable.userId,
      set: {
        newMatchingJobs: newMatchingJobs ?? sql`new_matching_jobs`,
        highMatchJobs: highMatchJobs ?? sql`high_match_jobs`,
        savedSearchUpdates: savedSearchUpdates ?? sql`saved_search_updates`,
        emailNotifications: emailNotifications ?? sql`email_notifications`,
        pushNotifications: pushNotifications ?? sql`push_notifications`,
        updatedAt: new Date(),
      },
    })
    .returning();

  res.json({ preferences: prefs });
});

// ─── Sources ──────────────────────────────────────────────────────────────────

// GET /jobs/sources — List all available job sources
router.get("/jobs/sources", requireAuth, (req, res): void => {
  const providers = providerRegistry.getAllProviders();
  const sources = providers.map((p) => ({
    name: p.getSourceName(),
    displayName: p.getSourceDisplayName(),
  }));

  res.json({ sources });
});

export default router;
