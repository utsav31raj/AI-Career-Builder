import { pgTable, serial, text, integer, timestamp, boolean, pgEnum, uniqueIndex, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

// Enums
export const jobSourceEnum = pgEnum("job_source", [
  "linkedin",
  "indeed",
  "naukri",
  "internshala",
  "wellfound",
  "unstop",
  "glassdoor",
  "foundit",
  "cutshort",
  "hirist",
  "yc",
  "company_portal",
  "greenhouse",
  "lever",
]);

export const employmentTypeEnum = pgEnum("employment_type", [
  "full_time",
  "part_time",
  "contract",
  "internship",
  "freelance",
]);

export const experienceLevelEnum = pgEnum("experience_level", [
  "entry",
  "junior",
  "mid",
  "senior",
  "lead",
  "manager",
  "director",
]);

export const recommendationCategoryEnum = pgEnum("recommendation_category", [
  "apply_immediately",
  "good_fit",
  "low_priority",
]);

export const priorityTagEnum = pgEnum("priority_tag", [
  "high",
  "medium",
  "low",
]);

// Aggregated Jobs Table
export const aggregatedJobsTable = pgTable("aggregated_jobs", {
  id: serial("id").primaryKey(),
  externalId: text("external_id").notNull(),
  source: jobSourceEnum("source").notNull(),
  company: text("company").notNull(),
  companyLogo: text("company_logo"),
  title: text("title").notNull(),
  description: text("description"),
  location: text("location"),
  remote: boolean("remote").notNull().default(false),
  employmentType: employmentTypeEnum("employment_type"),
  experienceLevel: experienceLevelEnum("experience_level"),
  salaryMin: integer("salary_min"),
  salaryMax: integer("salary_max"),
  skills: text("skills").notNull().array().default([]),
  technologies: text("technologies").notNull().array().default([]),
  benefits: text("benefits").notNull().array().default([]),
  postedDate: timestamp("posted_date"),
  applicationUrl: text("application_url").notNull(),
  companyWebsite: text("company_website"),
  jobType: text("job_type"),
  isNew: boolean("is_new").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
}, (table) => [
  uniqueIndex("unique_external_source_idx").on(table.externalId, table.source),
  index("aggregated_jobs_source_idx").on(table.source),
  index("aggregated_jobs_posted_date_idx").on(table.postedDate),
]);

// Extended Bookmarks Table (replaces simple job_bookmarks)
export const bookmarkedJobsTable = pgTable("bookmarked_jobs", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  aggregatedJobId: integer("aggregated_job_id")
    .notNull()
    .references(() => aggregatedJobsTable.id, { onDelete: "cascade" }),
  notes: text("notes"),
  priorityTag: priorityTagEnum("priority_tag"),
  applyLater: boolean("apply_later").notNull().default(false),
  bookmarkedAt: timestamp("bookmarked_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("unique_user_bookmark_idx").on(table.userId, table.aggregatedJobId),
]);

// Saved Searches Table
export const savedSearchesTable = pgTable("saved_searches", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  keywords: text("keywords"),
  locations: text("locations").notNull().array().default([]),
  sources: jobSourceEnum("sources").array().default([]),
  employmentTypes: employmentTypeEnum("employment_types").array().default([]),
  experienceLevels: experienceLevelEnum("experience_levels").array().default([]),
  remoteOnly: boolean("remote_only").notNull().default(false),
  salaryMin: integer("salary_min"),
  salaryMax: integer("salary_max"),
  skills: text("skills").notNull().array().default([]),
  lastRunAt: timestamp("last_run_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
}, (table) => [
  index("saved_searches_user_idx").on(table.userId),
]);

// Notification Preferences Table
export const notificationPreferencesTable = pgTable("notification_preferences", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" })
    .unique(),
  newMatchingJobs: boolean("new_matching_jobs").notNull().default(true),
  highMatchJobs: boolean("high_match_jobs").notNull().default(true),
  savedSearchUpdates: boolean("saved_search_updates").notNull().default(true),
  emailNotifications: boolean("email_notifications").notNull().default(false),
  pushNotifications: boolean("push_notifications").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

// Job Source Sync Logs Table
export const jobSourceSyncLogsTable = pgTable("job_source_sync_logs", {
  id: serial("id").primaryKey(),
  source: jobSourceEnum("source").notNull(),
  syncStartedAt: timestamp("sync_started_at", { withTimezone: true }).notNull(),
  syncCompletedAt: timestamp("sync_completed_at", { withTimezone: true }),
  status: text("status").notNull(), // "running", "completed", "failed"
  jobsFound: integer("jobs_found").notNull().default(0),
  jobsAdded: integer("jobs_added").notNull().default(0),
  jobsUpdated: integer("jobs_updated").notNull().default(0),
  errorMessage: text("error_message"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index("job_sync_logs_source_idx").on(table.source),
  index("job_sync_logs_started_idx").on(table.syncStartedAt),
]);

// Insert Schemas
export const insertAggregatedJobSchema = createInsertSchema(aggregatedJobsTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertBookmarkedJobSchema = createInsertSchema(bookmarkedJobsTable).omit({
  id: true,
  bookmarkedAt: true,
});

export const insertSavedSearchSchema = createInsertSchema(savedSearchesTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  lastRunAt: true,
});

export const insertNotificationPreferencesSchema = createInsertSchema(notificationPreferencesTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertJobSourceSyncLogSchema = createInsertSchema(jobSourceSyncLogsTable).omit({
  id: true,
  createdAt: true,
});

// Types
export type JobSource = z.infer<typeof jobSourceEnum>;
export type EmploymentType = z.infer<typeof employmentTypeEnum>;
export type ExperienceLevel = z.infer<typeof experienceLevelEnum>;
export type RecommendationCategory = z.infer<typeof recommendationCategoryEnum>;
export type PriorityTag = z.infer<typeof priorityTagEnum>;

export type AggregatedJob = typeof aggregatedJobsTable.$inferSelect;
export type InsertAggregatedJob = z.infer<typeof insertAggregatedJobSchema>;
export type BookmarkedJob = typeof bookmarkedJobsTable.$inferSelect;
export type InsertBookmarkedJob = z.infer<typeof insertBookmarkedJobSchema>;
export type SavedSearch = typeof savedSearchesTable.$inferSelect;
export type InsertSavedSearch = z.infer<typeof insertSavedSearchSchema>;
export type NotificationPreferences = typeof notificationPreferencesTable.$inferSelect;
export type InsertNotificationPreferences = z.infer<typeof insertNotificationPreferencesSchema>;
export type JobSourceSyncLog = typeof jobSourceSyncLogsTable.$inferSelect;
export type InsertJobSourceSyncLog = z.infer<typeof insertJobSourceSyncLogSchema>;
