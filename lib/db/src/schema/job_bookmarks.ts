import { pgTable, serial, integer, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { usersTable } from "./users";
import { jobsTable } from "./jobs";

export const jobBookmarksTable = pgTable("job_bookmarks", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  jobId: integer("job_id")
    .notNull()
    .references(() => jobsTable.id, { onDelete: "cascade" }),
  bookmarkedAt: timestamp("bookmarked_at").notNull().defaultNow(),
}, (table) => [
  uniqueIndex("unique_user_job_idx").on(table.userId, table.jobId),
]);

export type JobBookmark = typeof jobBookmarksTable.$inferSelect;
export type NewJobBookmark = typeof jobBookmarksTable.$inferInsert;
