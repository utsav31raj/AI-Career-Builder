import { pgTable, serial, text, integer, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const applicationStatusEnum = pgEnum("application_status", [
  "saved",
  "applied",
  "assessment_scheduled",
  "interview_scheduled",
  "hr_round",
  "technical_round",
  "offer_received",
  "rejected",
  "withdrawn",
]);

export const applicationSourceEnum = pgEnum("application_source", [
  "linkedin",
  "internshala",
  "company_website",
  "referral",
  "job_board",
  "other",
]);

export const jobApplicationsTable = pgTable("job_applications", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  companyName: text("company_name").notNull(),
  jobTitle: text("job_title").notNull(),
  jobLocation: text("job_location"),
  applicationDate: timestamp("application_date", { withTimezone: true }).notNull().defaultNow(),
  source: applicationSourceEnum("source").notNull().default("other"),
  jobUrl: text("job_url"),
  status: applicationStatusEnum("status").notNull().default("saved"),
  personalNotes: text("personal_notes"),
  priority: integer("priority").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertJobApplicationSchema = createInsertSchema(jobApplicationsTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const applicationStatusSchema = z.enum([
  "saved",
  "applied",
  "assessment_scheduled",
  "interview_scheduled",
  "hr_round",
  "technical_round",
  "offer_received",
  "rejected",
  "withdrawn",
]);

export const applicationSourceSchema = z.enum([
  "linkedin",
  "internshala",
  "company_website",
  "referral",
  "job_board",
  "other",
]);

export type JobApplication = typeof jobApplicationsTable.$inferSelect;
export type InsertJobApplication = z.infer<typeof insertJobApplicationSchema>;
export type ApplicationStatus = z.infer<typeof applicationStatusSchema>;
export type ApplicationSource = z.infer<typeof applicationSourceSchema>;
