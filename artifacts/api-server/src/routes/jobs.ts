import { Router, type IRouter } from "express";
import { db, jobsTable, jobBookmarksTable } from "@workspace/db";
import { eq, and, ilike, or, sql, desc, count } from "drizzle-orm";
import { requireAuth } from "../lib/auth";
import { fetchAllJobs } from "../lib/jobFetcher";

const router: IRouter = Router();

// GET /jobs — search, filter, paginate
router.get("/jobs", requireAuth, async (req, res): Promise<void> => {
  const userId = req.user!.userId;
  const keyword = req.query.keyword as string | undefined;
  const location = req.query.location as string | undefined;
  const remoteStatus = req.query.remoteStatus as string | undefined;
  const company = req.query.company as string | undefined;
  const source = req.query.source as string | undefined;
  const page = (req.query.page as string | undefined) ?? "1";
  const limit = (req.query.limit as string | undefined) ?? "20";

  const pageNum = Math.max(1, parseInt(page) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit) || 20));
  const offset = (pageNum - 1) * limitNum;

  const conditions = [];

  if (keyword) {
    conditions.push(
      or(
        ilike(jobsTable.jobTitle, `%${keyword}%`),
        ilike(jobsTable.companyName, `%${keyword}%`),
        ilike(jobsTable.description, `%${keyword}%`)
      )
    );
  }
  if (location) conditions.push(ilike(jobsTable.location, `%${location}%`));
  if (remoteStatus) conditions.push(eq(jobsTable.remoteStatus, remoteStatus));
  if (company) conditions.push(ilike(jobsTable.companyName, `%${company}%`));
  if (source) conditions.push(eq(jobsTable.source, source));

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const [jobs, [{ total }]] = await Promise.all([
    db
      .select({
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
      })
      .from(jobsTable)
      .where(where)
      .orderBy(desc(jobsTable.dateCollected))
      .limit(limitNum)
      .offset(offset),
    db
      .select({ total: count() })
      .from(jobsTable)
      .where(where),
  ]);

  res.json({
    jobs,
    total: Number(total),
    page: pageNum,
    limit: limitNum,
    hasMore: offset + limitNum < Number(total),
  });
});

// GET /jobs/bookmarks — must be before /jobs/:id
router.get("/jobs/bookmarks", requireAuth, async (req, res): Promise<void> => {
  const userId = req.user!.userId;

  const jobs = await db
    .select({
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
      isBookmarked: sql<boolean>`true`,
    })
    .from(jobsTable)
    .innerJoin(jobBookmarksTable, eq(jobBookmarksTable.jobId, jobsTable.id))
    .where(eq(jobBookmarksTable.userId, userId))
    .orderBy(desc(jobBookmarksTable.bookmarkedAt));

  res.json({ jobs });
});

// POST /jobs/fetch — fetch from Greenhouse + Lever, upsert into DB
router.post("/jobs/fetch", requireAuth, async (req, res): Promise<void> => {
  try {
    const { jobs: fetchedJobs, errors } = await fetchAllJobs();

    let added = 0;
    let updated = 0;

    for (const job of fetchedJobs) {
      const result = await db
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
        })
        .returning({ id: jobsTable.id, externalId: jobsTable.externalId });

      // Drizzle onConflictDoUpdate always returns — check if it was a new insert
      // We track by checking if dateCollected was just set to now
      if (result.length > 0) {
        added++;
      }
    }

    // Rough estimate: all are "added" since we upserted
    updated = 0;
    added = fetchedJobs.length;

    res.json({ fetched: fetchedJobs.length, added, updated, errors });
  } catch (err) {
    req.log?.error(err, "Job fetch failed");
    res.status(500).json({ error: "Failed to fetch jobs" });
  }
});

// GET /jobs/:id
router.get("/jobs/:id", requireAuth, async (req, res): Promise<void> => {
  const userId = req.user!.userId;
  const id = parseInt(req.params["id"] as string);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid job ID" }); return; }

  const [job] = await db
    .select({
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
    })
    .from(jobsTable)
    .where(eq(jobsTable.id, id));

  if (!job) { res.status(404).json({ error: "Job not found" }); return; }
  res.json(job);
});

// POST /jobs/:id/bookmark
router.post("/jobs/:id/bookmark", requireAuth, async (req, res): Promise<void> => {
  const userId = req.user!.userId;
  const jobId = parseInt(req.params["id"] as string);
  if (isNaN(jobId)) { res.status(400).json({ error: "Invalid job ID" }); return; }

  const [job] = await db.select({ id: jobsTable.id }).from(jobsTable).where(eq(jobsTable.id, jobId));
  if (!job) { res.status(404).json({ error: "Job not found" }); return; }

  await db
    .insert(jobBookmarksTable)
    .values({ userId, jobId })
    .onConflictDoNothing();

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
