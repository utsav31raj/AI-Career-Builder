import { pgTable, serial, text, integer, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";
import { jobsTable } from "./jobs";

export const recommendationTypeEnum = pgEnum("recommendation_type", [
  "strongly_recommended",
  "recommended_after_improvements",
  "not_recommended",
]);

export const applicationAiAnalysisTable = pgTable("application_ai_analysis", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  jobId: integer("job_id")
    .notNull()
    .references(() => jobsTable.id, { onDelete: "cascade" }),
  readinessScore: integer("readiness_score").notNull(),
  recommendationType: recommendationTypeEnum("recommendation_type").notNull(),
  strengths: text("strengths").notNull().array(),
  missingSkills: text("missing_skills").notNull().array(),
  improvementAreas: text("improvement_areas").notNull().array(),
  recommendations: text("recommendations").notNull().array(),
  missingKeywords: text("missing_keywords").notNull().array(),
  atsTips: text("ats_tips").notNull().array(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  {
    uniqueUserJob: {
      name: "unique_user_job_analysis",
      columns: [table.userId, table.jobId],
    },
  },
]);

export const generatedCoverLettersTable = pgTable("generated_cover_letters", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  jobId: integer("job_id")
    .notNull()
    .references(() => jobsTable.id, { onDelete: "cascade" }),
  content: text("content").notNull(),
  editedContent: text("edited_content"),
  version: integer("version").notNull().default(1),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
}, (table) => [
  {
    uniqueJobVersion: {
      name: "unique_job_version",
      columns: [table.userId, table.jobId, table.version],
    },
  },
]);

export const questionCategoryEnum = pgEnum("question_category", [
  "technical",
  "behavioral",
  "hr",
]);

export const interviewPreparationSetsTable = pgTable("interview_preparation_sets", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  jobId: integer("job_id")
    .notNull()
    .references(() => jobsTable.id, { onDelete: "cascade" }),
  technicalQuestions: text("technical_questions").notNull().array(),
  behavioralQuestions: text("behavioral_questions").notNull().array(),
  hrQuestions: text("hr_questions").notNull().array(),
  topicsToRevise: text("topics_to_revise").notNull().array(),
  keyConcepts: text("key_concepts").notNull().array(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  {
    uniqueUserJobPrep: {
      name: "unique_user_job_prep",
      columns: [table.userId, table.jobId],
    },
  },
]);

export const insertApplicationAiAnalysisSchema = createInsertSchema(applicationAiAnalysisTable).omit({
  id: true,
  createdAt: true,
});

export const insertGeneratedCoverLetterSchema = createInsertSchema(generatedCoverLettersTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertInterviewPreparationSetSchema = createInsertSchema(interviewPreparationSetsTable).omit({
  id: true,
  createdAt: true,
});

export const recommendationTypeSchema = z.enum([
  "strongly_recommended",
  "recommended_after_improvements",
  "not_recommended",
]);

export const questionCategorySchema = z.enum(["technical", "behavioral", "hr"]);

export type ApplicationAiAnalysis = typeof applicationAiAnalysisTable.$inferSelect;
export type InsertApplicationAiAnalysis = z.infer<typeof insertApplicationAiAnalysisSchema>;
export type GeneratedCoverLetter = typeof generatedCoverLettersTable.$inferSelect;
export type InsertGeneratedCoverLetter = z.infer<typeof insertGeneratedCoverLetterSchema>;
export type InterviewPreparationSet = typeof interviewPreparationSetsTable.$inferSelect;
export type InsertInterviewPreparationSet = z.infer<typeof insertInterviewPreparationSetSchema>;
export type RecommendationType = z.infer<typeof recommendationTypeSchema>;
export type QuestionCategory = z.infer<typeof questionCategorySchema>;
