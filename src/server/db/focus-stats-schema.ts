import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  date,
  index,
  jsonb,
  primaryKey,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import type { FocusMode } from "@/app/post-session-break";
import { user } from "./auth-schema";
import { appSchema } from "./schema";

type PendingFocusStart = {
  categoryId: string;
  mode: FocusMode;
  plannedMinutes: number | null;
  startedAt: number;
};

export const focusStatsSettings = appSchema.table("focus_stats_settings", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  timeZone: text("time_zone").notNull(),
  automaticTimeZone: boolean("automatic_time_zone").default(true).notNull(),
});

export const focusStatsReceipt = appSchema.table(
  "focus_stats_receipt",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    timerId: text("timer_id").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    pending: jsonb("pending").$type<PendingFocusStart>(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.timerId] }),
    index("focus_stats_receipt_expiry_idx").on(table.expiresAt),
  ],
);

function totals() {
  return {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    categoryId: text("category_id").notNull(),
    focusedMs: bigint("focused_ms", { mode: "number" })
      .notNull()
      .default(sql`0`),
    completions: bigint("completions", { mode: "number" })
      .notNull()
      .default(sql`0`),
  };
}

export const focusDaily = appSchema.table(
  "focus_daily",
  {
    ...totals(),
    day: date("day", { mode: "string" }).notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.day, table.categoryId] }),
    index("focus_daily_retention_idx").on(table.day),
  ],
);

export const focusLifetime = appSchema.table(
  "focus_lifetime",
  totals(),
  (table) => [primaryKey({ columns: [table.userId, table.categoryId] })],
);
