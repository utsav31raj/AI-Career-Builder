import { Router, type IRouter } from "express";
import {
  db,
  jobApplicationsTable,
  applicationNotesTable,
  applicationRemindersTable,
} from "@workspace/db";
import type { ApplicationStatus, ApplicationSource, NoteType, ReminderType } from "@workspace/db";
import { eq, and, ilike, or, desc, asc, count, gte, lte, sql } from "drizzle-orm";
import { requireAuth } from "../lib/auth";

const router: IRouter = Router();

// GET /applications/stats — must come before /applications/:id
router.get("/applications/stats", requireAuth, async (req, res): Promise<void> => {
  const userId = req.user!.userId;

  const statusCounts = await db
    .select({
      status: jobApplicationsTable.status,
      count: count(),
    })
    .from(jobApplicationsTable)
    .where(eq(jobApplicationsTable.userId, userId))
    .groupBy(jobApplicationsTable.status);

  const stats = {
    total: 0,
    saved: 0,
    applied: 0,
    assessmentScheduled: 0,
    interviewScheduled: 0,
    hrRound: 0,
    technicalRound: 0,
    offerReceived: 0,
    rejected: 0,
    withdrawn: 0,
  };

  for (const row of statusCounts) {
    stats.total += Number(row.count);
    const statusMap: Record<string, keyof typeof stats> = {
      saved: "saved",
      applied: "applied",
      assessment_scheduled: "assessmentScheduled",
      interview_scheduled: "interviewScheduled",
      hr_round: "hrRound",
      technical_round: "technicalRound",
      offer_received: "offerReceived",
      rejected: "rejected",
      withdrawn: "withdrawn",
    };
    const key = statusMap[row.status];
    if (key) {
      stats[key] = Number(row.count);
    }
  }

  res.json(stats);
});

// GET /applications — list with filtering and pagination
router.get("/applications", requireAuth, async (req, res): Promise<void> => {
  const userId = req.user!.userId;
  const status = req.query.status as ApplicationStatus | undefined;
  const company = req.query.company as string | undefined;
  const search = req.query.search as string | undefined;
  const dateFrom = req.query.dateFrom as string | undefined;
  const dateTo = req.query.dateTo as string | undefined;
  const sortBy = (req.query.sortBy as string | undefined) ?? "newest";
  const page = (req.query.page as string | undefined) ?? "1";
  const limit = (req.query.limit as string | undefined) ?? "20";

  const pageNum = Math.max(1, parseInt(page) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit) || 20));
  const offset = (pageNum - 1) * limitNum;

  const conditions = [eq(jobApplicationsTable.userId, userId)];

  if (status) {
    conditions.push(eq(jobApplicationsTable.status, status as ApplicationStatus));
  }
  if (company) {
    conditions.push(ilike(jobApplicationsTable.companyName, `%${company}%`));
  }
  if (search) {
    conditions.push(
      or(
        ilike(jobApplicationsTable.companyName, `%${search}%`),
        ilike(jobApplicationsTable.jobTitle, `%${search}%`)
      )!
    );
  }
  if (dateFrom) {
    conditions.push(gte(jobApplicationsTable.applicationDate, new Date(dateFrom)));
  }
  if (dateTo) {
    conditions.push(lte(jobApplicationsTable.applicationDate, new Date(dateTo)));
  }

  const where = and(...conditions);

  const orderExpr =
    sortBy === "oldest"
      ? asc(jobApplicationsTable.applicationDate)
      : sortBy === "priority"
      ? desc(jobApplicationsTable.priority)
      : desc(jobApplicationsTable.applicationDate);

  const [applications, [{ total }]] = await Promise.all([
    db
      .select()
      .from(jobApplicationsTable)
      .where(where)
      .orderBy(orderExpr)
      .limit(limitNum)
      .offset(offset),
    db
      .select({ total: count() })
      .from(jobApplicationsTable)
      .where(where),
  ]);

  res.json({
    applications,
    total: Number(total),
    page: pageNum,
    limit: limitNum,
    hasMore: offset + limitNum < Number(total),
  });
});

// POST /applications — create new application
router.post("/applications", requireAuth, async (req, res): Promise<void> => {
  const userId = req.user!.userId;
  const {
    companyName,
    jobTitle,
    jobLocation,
    applicationDate,
    source,
    jobUrl,
    status,
    personalNotes,
    priority,
  } = req.body;

  if (!companyName || !jobTitle) {
    res.status(400).json({ error: "Company name and job title are required" });
    return;
  }

  const [application] = await db
    .insert(jobApplicationsTable)
    .values({
      userId,
      companyName,
      jobTitle,
      jobLocation: jobLocation ?? null,
      applicationDate: applicationDate ? new Date(applicationDate) : new Date(),
      source: (source ?? "other") as ApplicationSource,
      jobUrl: jobUrl ?? null,
      status: (status ?? "saved") as ApplicationStatus,
      personalNotes: personalNotes ?? null,
      priority: priority ?? 0,
    })
    .returning();

  res.status(201).json(application);
});

// GET /applications/:id — get single application with notes and reminders
router.get("/applications/:id", requireAuth, async (req, res): Promise<void> => {
  const userId = req.user!.userId;
  const id = parseInt(req.params["id"] as string);

  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid application ID" });
    return;
  }

  const [application] = await db
    .select()
    .from(jobApplicationsTable)
    .where(and(eq(jobApplicationsTable.id, id), eq(jobApplicationsTable.userId, userId)));

  if (!application) {
    res.status(404).json({ error: "Application not found" });
    return;
  }

  const [notes, reminders] = await Promise.all([
    db
      .select()
      .from(applicationNotesTable)
      .where(eq(applicationNotesTable.applicationId, id))
      .orderBy(desc(applicationNotesTable.createdAt)),
    db
      .select()
      .from(applicationRemindersTable)
      .where(
        and(
          eq(applicationRemindersTable.applicationId, id),
          eq(applicationRemindersTable.userId, userId)
        )
      ),
  ]);

  res.json({ ...application, notes, reminders });
});

// PUT /applications/:id — update application
router.put("/applications/:id", requireAuth, async (req, res): Promise<void> => {
  const userId = req.user!.userId;
  const id = parseInt(req.params["id"] as string);

  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid application ID" });
    return;
  }

  const [existing] = await db
    .select()
    .from(jobApplicationsTable)
    .where(and(eq(jobApplicationsTable.id, id), eq(jobApplicationsTable.userId, userId)));

  if (!existing) {
    res.status(404).json({ error: "Application not found" });
    return;
  }

  const {
    companyName,
    jobTitle,
    jobLocation,
    applicationDate,
    source,
    jobUrl,
    status,
    personalNotes,
    priority,
  } = req.body;

  const [updated] = await db
    .update(jobApplicationsTable)
    .set({
      companyName: companyName ?? existing.companyName,
      jobTitle: jobTitle ?? existing.jobTitle,
      jobLocation: jobLocation ?? existing.jobLocation,
      applicationDate: applicationDate ? new Date(applicationDate) : existing.applicationDate,
      source: source !== undefined ? (source as ApplicationSource) : existing.source,
      jobUrl: jobUrl ?? existing.jobUrl,
      status: status !== undefined ? (status as ApplicationStatus) : existing.status,
      personalNotes: personalNotes ?? existing.personalNotes,
      priority: priority ?? existing.priority,
      updatedAt: new Date(),
    })
    .where(eq(jobApplicationsTable.id, id))
    .returning();

  res.json(updated);
});

// DELETE /applications/:id — delete application
router.delete("/applications/:id", requireAuth, async (req, res): Promise<void> => {
  const userId = req.user!.userId;
  const id = parseInt(req.params["id"] as string);

  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid application ID" });
    return;
  }

  const [existing] = await db
    .select()
    .from(jobApplicationsTable)
    .where(and(eq(jobApplicationsTable.id, id), eq(jobApplicationsTable.userId, userId)));

  if (!existing) {
    res.status(404).json({ error: "Application not found" });
    return;
  }

  await db.delete(jobApplicationsTable).where(eq(jobApplicationsTable.id, id));
  res.status(204).send();
});

// GET /applications/:id/notes — get notes for an application
router.get("/applications/:id/notes", requireAuth, async (req, res): Promise<void> => {
  const userId = req.user!.userId;
  const applicationId = parseInt(req.params["id"] as string);

  if (isNaN(applicationId)) {
    res.status(400).json({ error: "Invalid application ID" });
    return;
  }

  // Verify ownership
  const [application] = await db
    .select()
    .from(jobApplicationsTable)
    .where(
      and(
        eq(jobApplicationsTable.id, applicationId),
        eq(jobApplicationsTable.userId, userId)
      )
    );

  if (!application) {
    res.status(404).json({ error: "Application not found" });
    return;
  }

  const notes = await db
    .select()
    .from(applicationNotesTable)
    .where(eq(applicationNotesTable.applicationId, applicationId))
    .orderBy(desc(applicationNotesTable.createdAt));

  res.json({ notes });
});

// POST /applications/:id/notes — create note for an application
router.post("/applications/:id/notes", requireAuth, async (req, res): Promise<void> => {
  const userId = req.user!.userId;
  const applicationId = parseInt(req.params["id"] as string);

  if (isNaN(applicationId)) {
    res.status(400).json({ error: "Invalid application ID" });
    return;
  }

  // Verify ownership
  const [application] = await db
    .select()
    .from(jobApplicationsTable)
    .where(
      and(
        eq(jobApplicationsTable.id, applicationId),
        eq(jobApplicationsTable.userId, userId)
      )
    );

  if (!application) {
    res.status(404).json({ error: "Application not found" });
    return;
  }

  const { content, noteType } = req.body;

  if (!content) {
    res.status(400).json({ error: "Content is required" });
    return;
  }

  const [note] = await db
    .insert(applicationNotesTable)
    .values({
      applicationId,
      content,
      noteType: (noteType ?? "general") as NoteType,
    })
    .returning();

  res.status(201).json(note);
});

// PUT /notes/:noteId — update a note
router.put("/notes/:noteId", requireAuth, async (req, res): Promise<void> => {
  const userId = req.user!.userId;
  const noteId = parseInt(req.params["noteId"] as string);

  if (isNaN(noteId)) {
    res.status(400).json({ error: "Invalid note ID" });
    return;
  }

  const [existingNote] = await db
    .select()
    .from(applicationNotesTable)
    .where(eq(applicationNotesTable.id, noteId));

  if (!existingNote) {
    res.status(404).json({ error: "Note not found" });
    return;
  }

  // Verify ownership through application
  const [application] = await db
    .select()
    .from(jobApplicationsTable)
    .where(
      and(
        eq(jobApplicationsTable.id, existingNote.applicationId),
        eq(jobApplicationsTable.userId, userId)
      )
    );

  if (!application) {
    res.status(404).json({ error: "Note not found" });
    return;
  }

  const { content, noteType } = req.body;

  const [updated] = await db
    .update(applicationNotesTable)
    .set({
      content: content ?? existingNote.content,
      noteType: noteType !== undefined ? (noteType as NoteType) : existingNote.noteType,
      updatedAt: new Date(),
    })
    .where(eq(applicationNotesTable.id, noteId))
    .returning();

  res.json(updated);
});

// DELETE /notes/:noteId — delete a note
router.delete("/notes/:noteId", requireAuth, async (req, res): Promise<void> => {
  const userId = req.user!.userId;
  const noteId = parseInt(req.params["noteId"] as string);

  if (isNaN(noteId)) {
    res.status(400).json({ error: "Invalid note ID" });
    return;
  }

  const [existingNote] = await db
    .select()
    .from(applicationNotesTable)
    .where(eq(applicationNotesTable.id, noteId));

  if (!existingNote) {
    res.status(404).json({ error: "Note not found" });
    return;
  }

  // Verify ownership through application
  const [application] = await db
    .select()
    .from(jobApplicationsTable)
    .where(
      and(
        eq(jobApplicationsTable.id, existingNote.applicationId),
        eq(jobApplicationsTable.userId, userId)
      )
    );

  if (!application) {
    res.status(404).json({ error: "Note not found" });
    return;
  }

  await db.delete(applicationNotesTable).where(eq(applicationNotesTable.id, noteId));
  res.status(204).send();
});

// GET /reminders — get all reminders for user
router.get("/reminders", requireAuth, async (req, res): Promise<void> => {
  const userId = req.user!.userId;
  const includeDismissed = req.query.includeDismissed === "true";

  const conditions = [eq(applicationRemindersTable.userId, userId)];
  if (!includeDismissed) {
    conditions.push(eq(applicationRemindersTable.isDismissed, false));
  }

  const reminders = await db
    .select()
    .from(applicationRemindersTable)
    .where(and(...conditions))
    .orderBy(asc(applicationRemindersTable.reminderDate));

  res.json({ reminders });
});

// POST /reminders — create reminder
router.post("/reminders", requireAuth, async (req, res): Promise<void> => {
  const userId = req.user!.userId;
  const { applicationId, title, reminderDate, reminderType } = req.body;

  if (!applicationId || !title || !reminderDate) {
    res.status(400).json({ error: "Application ID, title, and reminder date are required" });
    return;
  }

  // Verify ownership
  const [application] = await db
    .select()
    .from(jobApplicationsTable)
    .where(
      and(
        eq(jobApplicationsTable.id, applicationId),
        eq(jobApplicationsTable.userId, userId)
      )
    );

  if (!application) {
    res.status(404).json({ error: "Application not found" });
    return;
  }

  const [reminder] = await db
    .insert(applicationRemindersTable)
    .values({
      applicationId,
      userId,
      title,
      reminderDate: new Date(reminderDate),
      reminderType: (reminderType ?? "deadline") as ReminderType,
    })
    .returning();

  res.status(201).json(reminder);
});

// PUT /reminders/:reminderId — update reminder
router.put("/reminders/:reminderId", requireAuth, async (req, res): Promise<void> => {
  const userId = req.user!.userId;
  const reminderId = parseInt(req.params["reminderId"] as string);

  if (isNaN(reminderId)) {
    res.status(400).json({ error: "Invalid reminder ID" });
    return;
  }

  const [existing] = await db
    .select()
    .from(applicationRemindersTable)
    .where(
      and(
        eq(applicationRemindersTable.id, reminderId),
        eq(applicationRemindersTable.userId, userId)
      )
    );

  if (!existing) {
    res.status(404).json({ error: "Reminder not found" });
    return;
  }

  const { title, reminderDate, reminderType } = req.body;

  const [updated] = await db
    .update(applicationRemindersTable)
    .set({
      title: title ?? existing.title,
      reminderDate: reminderDate ? new Date(reminderDate) : existing.reminderDate,
      reminderType: reminderType !== undefined ? (reminderType as ReminderType) : existing.reminderType,
    })
    .where(eq(applicationRemindersTable.id, reminderId))
    .returning();

  res.json(updated);
});

// DELETE /reminders/:reminderId — delete reminder
router.delete("/reminders/:reminderId", requireAuth, async (req, res): Promise<void> => {
  const userId = req.user!.userId;
  const reminderId = parseInt(req.params["reminderId"] as string);

  if (isNaN(reminderId)) {
    res.status(400).json({ error: "Invalid reminder ID" });
    return;
  }

  const [existing] = await db
    .select()
    .from(applicationRemindersTable)
    .where(
      and(
        eq(applicationRemindersTable.id, reminderId),
        eq(applicationRemindersTable.userId, userId)
      )
    );

  if (!existing) {
    res.status(404).json({ error: "Reminder not found" });
    return;
  }

  await db
    .delete(applicationRemindersTable)
    .where(eq(applicationRemindersTable.id, reminderId));

  res.status(204).send();
});

// POST /reminders/:reminderId/dismiss — dismiss reminder
router.post("/reminders/:reminderId/dismiss", requireAuth, async (req, res): Promise<void> => {
  const userId = req.user!.userId;
  const reminderId = parseInt(req.params["reminderId"] as string);

  if (isNaN(reminderId)) {
    res.status(400).json({ error: "Invalid reminder ID" });
    return;
  }

  const [existing] = await db
    .select()
    .from(applicationRemindersTable)
    .where(
      and(
        eq(applicationRemindersTable.id, reminderId),
        eq(applicationRemindersTable.userId, userId)
      )
    );

  if (!existing) {
    res.status(404).json({ error: "Reminder not found" });
    return;
  }

  const [updated] = await db
    .update(applicationRemindersTable)
    .set({ isDismissed: true })
    .where(eq(applicationRemindersTable.id, reminderId))
    .returning();

  res.json(updated);
});

export default router;
