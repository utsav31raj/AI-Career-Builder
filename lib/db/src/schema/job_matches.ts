import { pgTable, serial, integer, json, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { usersTable } from "./users";
import { jobsTable } from "./jobs";

export const jobMatchesTable = pgTable("job_matches", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  jobId: integer("job_id")
    .notNull()
    .references(() => jobsTable.id, { onDelete: "cascade" }),
  totalScore: integer("total_score").notNull().default(0),
  skillsScore: integer("skills_score").notNull().default(0),
  techScore: integer("tech_score").notNull().default(0),
  experienceScore: integer("experience_score").notNull().default(0),
  educationScore: integer("education_score").notNull().default(0),
  keywordScore: integer("keyword_score").notNull().default(0),
  matchedSkills: json("matched_skills").$type<string[]>(),
  matchedTech: json("matched_tech").$type<string[]>(),
  matchedKeywords: json("matched_keywords").$type<string[]>(),
  missingSkills: json("missing_skills").$type<string[]>(),
  missingTech: json("missing_tech").$type<string[]>(),
  missingKeywords: json("missing_keywords").$type<string[]>(),
  strengths: json("strengths").$type<string[]>(),
  weaknesses: json("weaknesses").$type<string[]>(),
  recommendations: json("recommendations").$type<string[]>(),
  resumeVersion: timestamp("resume_version"),
  calculatedAt: timestamp("calculated_at").notNull().defaultNow(),
}, (table) => [
  uniqueIndex("unique_user_job_match_idx").on(table.userId, table.jobId),
]);

export type JobMatch = typeof jobMatchesTable.$inferSelect;
export type NewJobMatch = typeof jobMatchesTable.$inferInsert;
