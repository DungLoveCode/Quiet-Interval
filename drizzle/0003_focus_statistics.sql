CREATE TABLE "quiet_interval"."focus_daily" (
	"user_id" text NOT NULL,
	"category_id" text NOT NULL,
	"focused_ms" bigint DEFAULT 0 NOT NULL,
	"completions" bigint DEFAULT 0 NOT NULL,
	"day" date NOT NULL,
	CONSTRAINT "focus_daily_user_id_day_category_id_pk" PRIMARY KEY("user_id","day","category_id")
);
--> statement-breakpoint
CREATE TABLE "quiet_interval"."focus_lifetime" (
	"user_id" text NOT NULL,
	"category_id" text NOT NULL,
	"focused_ms" bigint DEFAULT 0 NOT NULL,
	"completions" bigint DEFAULT 0 NOT NULL,
	CONSTRAINT "focus_lifetime_user_id_category_id_pk" PRIMARY KEY("user_id","category_id")
);
--> statement-breakpoint
CREATE TABLE "quiet_interval"."focus_stats_receipt" (
	"user_id" text NOT NULL,
	"timer_id" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"pending" jsonb,
	CONSTRAINT "focus_stats_receipt_user_id_timer_id_pk" PRIMARY KEY("user_id","timer_id")
);
--> statement-breakpoint
CREATE TABLE "quiet_interval"."focus_stats_settings" (
	"user_id" text PRIMARY KEY NOT NULL,
	"time_zone" text NOT NULL
);
--> statement-breakpoint
ALTER TABLE "quiet_interval"."focus_daily" ADD CONSTRAINT "focus_daily_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "quiet_interval"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quiet_interval"."focus_lifetime" ADD CONSTRAINT "focus_lifetime_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "quiet_interval"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quiet_interval"."focus_stats_receipt" ADD CONSTRAINT "focus_stats_receipt_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "quiet_interval"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quiet_interval"."focus_stats_settings" ADD CONSTRAINT "focus_stats_settings_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "quiet_interval"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "focus_daily_retention_idx" ON "quiet_interval"."focus_daily" USING btree ("day");--> statement-breakpoint
CREATE INDEX "focus_stats_receipt_expiry_idx" ON "quiet_interval"."focus_stats_receipt" USING btree ("expires_at");
--> statement-breakpoint
-- Existing records have UTC timestamps and no saved account time zone.
INSERT INTO "quiet_interval"."focus_stats_settings" ("user_id", "time_zone")
SELECT DISTINCT "user_id", 'UTC' FROM "quiet_interval"."focus_session";
--> statement-breakpoint
INSERT INTO "quiet_interval"."focus_lifetime" ("user_id", "category_id", "focused_ms", "completions")
SELECT "user_id", "category_id", SUM("focused_ms"), COUNT(*)
FROM "quiet_interval"."focus_session"
WHERE "finished_at" IS NOT NULL
GROUP BY "user_id", "category_id";
--> statement-breakpoint
WITH cutoff AS (
  SELECT (now() AT TIME ZONE 'UTC')::date - 29 AS oldest
), contributions AS (
  SELECT s."user_id", s."category_id", d."day"::date AS "day",
    (EXTRACT(EPOCH FROM (
      LEAST(i."ended_at" AT TIME ZONE 'UTC', d."day" + interval '1 day')
      - GREATEST(i."started_at" AT TIME ZONE 'UTC', d."day")
    )) * 1000)::bigint AS "focused_ms",
    0 AS "completions"
  FROM "quiet_interval"."focus_interval" i
  JOIN "quiet_interval"."focus_session" s USING ("user_id", "timer_id")
  CROSS JOIN cutoff
  CROSS JOIN LATERAL generate_series(
    GREATEST(date_trunc('day', i."started_at" AT TIME ZONE 'UTC'), cutoff.oldest::timestamp),
    date_trunc('day', (i."ended_at" AT TIME ZONE 'UTC') - interval '1 millisecond'),
    interval '1 day'
  ) d("day")
  WHERE s."finished_at" IS NOT NULL
  UNION ALL
  SELECT s."user_id", s."category_id", (s."finished_at" AT TIME ZONE 'UTC')::date, 0, 1
  FROM "quiet_interval"."focus_session" s CROSS JOIN cutoff
  WHERE (s."finished_at" AT TIME ZONE 'UTC')::date >= cutoff.oldest
)
INSERT INTO "quiet_interval"."focus_daily" ("user_id", "category_id", "day", "focused_ms", "completions")
SELECT "user_id", "category_id", "day", SUM("focused_ms"), SUM("completions")
FROM contributions GROUP BY "user_id", "category_id", "day";
--> statement-breakpoint
INSERT INTO "quiet_interval"."focus_stats_receipt" ("user_id", "timer_id", "expires_at", "pending")
SELECT "user_id", "timer_id", COALESCE("finished_at", "started_at") + interval '7 days',
  CASE WHEN "finished_at" IS NULL THEN jsonb_build_object(
    'categoryId', "category_id", 'mode', "mode", 'plannedMinutes', "planned_minutes",
    'startedAt', (EXTRACT(EPOCH FROM "started_at") * 1000)::bigint
  ) END
FROM "quiet_interval"."focus_session"
WHERE COALESCE("finished_at", "started_at") + interval '7 days' > now();
