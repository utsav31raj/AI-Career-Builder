import { pgTable, serial, text, integer, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { jobApplicationsTable } from "./job_applications";

export const noteTypeEnum = pgEnum("note_type", [
  "general",
  "interview_feedback",
  "preparation",
  "follow_up",
]);

export const applicationNotesTable = pgTable("application_notes", {
  id: serial("id").primaryKey(),
  applicationId: integer("application_id")
    .notNull()
    .references(() => jobApplicationsTable.id, { onDelete: "cascade" }),
  content: text("content").notNull(),
  noteType: noteTypeEnum("note_type").notNull().default("general"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertApplicationNoteSchema = createInsertSchema(applicationNotesTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const noteTypeSchema = z.enum(["general", "interview_feedback", "preparation", "follow_up"]);

export type ApplicationNote = typeof applicationNotesTable.$inferSelect;
export type InsertApplicationNote = z.infer<typeof insertApplicationNoteSchema>;
export type NoteType = z.infer<typeof noteTypeSchema>;
