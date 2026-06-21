import { pgTable, serial, text, integer, timestamp, boolean, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";
import { jobApplicationsTable } from "./job_applications";

export const reminderTypeEnum = pgEnum("reminder_type", [
  "assessment",
  "interview",
  "deadline",
  "follow_up",
]);

export const applicationRemindersTable = pgTable("application_reminders", {
  id: serial("id").primaryKey(),
  applicationId: integer("application_id")
    .notNull()
    .references(() => jobApplicationsTable.id, { onDelete: "cascade" }),
  userId: integer("user_id")
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  reminderDate: timestamp("reminder_date", { withTimezone: true }).notNull(),
  reminderType: reminderTypeEnum("reminder_type").notNull().default("deadline"),
  isDismissed: boolean("is_dismissed").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertApplicationReminderSchema = createInsertSchema(applicationRemindersTable).omit({
  id: true,
  createdAt: true,
});

export const reminderTypeSchema = z.enum(["assessment", "interview", "deadline", "follow_up"]);

export type ApplicationReminder = typeof applicationRemindersTable.$inferSelect;
export type InsertApplicationReminder = z.infer<typeof insertApplicationReminderSchema>;
export type ReminderType = z.infer<typeof reminderTypeSchema>;
