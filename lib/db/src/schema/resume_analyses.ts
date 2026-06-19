import { pgTable, serial, integer, text, jsonb, timestamp } from "drizzle-orm/pg-core";
import { usersTable } from "./users";

export const resumeAnalysesTable = pgTable("resume_analyses", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .unique()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  extractedText: text("extracted_text"),
  name: text("name"),
  email: text("email"),
  phone: text("phone"),
  skills: text("skills").array().notNull().default([]),
  education: jsonb("education").notNull().default([]),
  experience: jsonb("experience").notNull().default([]),
  projects: jsonb("projects").notNull().default([]),
  certifications: text("certifications").array().notNull().default([]),
  completenessScore: integer("completeness_score").notNull().default(0),
  suggestions: text("suggestions").array().notNull().default([]),
  analyzedAt: timestamp("analyzed_at").notNull().defaultNow(),
});

export type ResumeAnalysis = typeof resumeAnalysesTable.$inferSelect;
export type NewResumeAnalysis = typeof resumeAnalysesTable.$inferInsert;
