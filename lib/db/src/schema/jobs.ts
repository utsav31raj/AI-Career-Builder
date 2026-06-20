import { pgTable, serial, text, boolean, timestamp } from "drizzle-orm/pg-core";

export const jobsTable = pgTable("jobs", {
  id: serial("id").primaryKey(),
  externalId: text("external_id").notNull().unique(),
  companyName: text("company_name").notNull(),
  jobTitle: text("job_title").notNull(),
  location: text("location"),
  employmentType: text("employment_type"),
  remoteStatus: text("remote_status"), // "remote" | "hybrid" | "onsite"
  description: text("description"),
  applyUrl: text("apply_url").notNull(),
  source: text("source").notNull(), // "greenhouse" | "lever"
  datePosted: timestamp("date_posted"),
  dateCollected: timestamp("date_collected").notNull().defaultNow(),
  isActive: boolean("is_active").notNull().default(true),
});

export type Job = typeof jobsTable.$inferSelect;
export type NewJob = typeof jobsTable.$inferInsert;
