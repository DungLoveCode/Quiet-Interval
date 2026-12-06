CREATE TABLE "quiet_interval"."focus_category" (
	"user_id" text NOT NULL,
	"category_id" text NOT NULL,
	"activity" text NOT NULL,
	"label" text NOT NULL,
	CONSTRAINT "focus_category_user_id_category_id_pk" PRIMARY KEY("user_id","category_id"),
	CONSTRAINT "focus_category_activity" CHECK ("quiet_interval"."focus_category"."activity" in ('study', 'work'))
);
--> statement-breakpoint
CREATE TABLE "quiet_interval"."focus_interval" (
	"user_id" text NOT NULL,
	"timer_id" text NOT NULL,
	"position" integer NOT NULL,
	"started_at" timestamp with time zone NOT NULL,
	"ended_at" timestamp with time zone NOT NULL,
	CONSTRAINT "focus_interval_user_id_timer_id_position_pk" PRIMARY KEY("user_id","timer_id","position"),
	CONSTRAINT "focus_interval_bounds" CHECK ("quiet_interval"."focus_interval"."ended_at" > "quiet_interval"."focus_interval"."started_at")
);
--> statement-breakpoint
CREATE TABLE "quiet_interval"."focus_session" (
	"user_id" text NOT NULL,
	"timer_id" text NOT NULL,
	"category_id" text NOT NULL,
	"category_label" text NOT NULL,
	"mode" text NOT NULL,
	"planned_minutes" integer,
	"started_at" timestamp with time zone NOT NULL,
	"finished_at" timestamp with time zone,
	"focused_ms" bigint,
	"paused_ms" bigint,
	"reason" text,
	CONSTRAINT "focus_session_user_id_timer_id_pk" PRIMARY KEY("user_id","timer_id"),
	CONSTRAINT "focus_session_plan" CHECK (("quiet_interval"."focus_session"."mode" = 'countdown' and "quiet_interval"."focus_session"."planned_minutes" is not null
           and "quiet_interval"."focus_session"."planned_minutes" between 1 and 180)
        or ("quiet_interval"."focus_session"."mode" = 'stopwatch' and "quiet_interval"."focus_session"."planned_minutes" is null)),
	CONSTRAINT "focus_session_finish" CHECK (("quiet_interval"."focus_session"."finished_at" is null and "quiet_interval"."focus_session"."reason" is null
           and "quiet_interval"."focus_session"."focused_ms" is null and "quiet_interval"."focus_session"."paused_ms" is null)
        or ("quiet_interval"."focus_session"."finished_at" is not null and "quiet_interval"."focus_session"."finished_at" > "quiet_interval"."focus_session"."started_at"
           and "quiet_interval"."focus_session"."reason" is not null and "quiet_interval"."focus_session"."reason" in ('completed', 'early')
           and "quiet_interval"."focus_session"."focused_ms" is not null and "quiet_interval"."focus_session"."focused_ms" > 0
           and "quiet_interval"."focus_session"."paused_ms" is not null and "quiet_interval"."focus_session"."paused_ms" >= 0))
);
--> statement-breakpoint
ALTER TABLE "quiet_interval"."focus_category" ADD CONSTRAINT "focus_category_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "quiet_interval"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quiet_interval"."focus_interval" ADD CONSTRAINT "focus_interval_user_id_timer_id_focus_session_user_id_timer_id_fk" FOREIGN KEY ("user_id","timer_id") REFERENCES "quiet_interval"."focus_session"("user_id","timer_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quiet_interval"."focus_session" ADD CONSTRAINT "focus_session_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "quiet_interval"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quiet_interval"."focus_session" ADD CONSTRAINT "focus_session_user_id_category_id_focus_category_user_id_category_id_fk" FOREIGN KEY ("user_id","category_id") REFERENCES "quiet_interval"."focus_category"("user_id","category_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "focus_session_history_idx" ON "quiet_interval"."focus_session" USING btree ("user_id","finished_at" DESC NULLS LAST) WHERE "quiet_interval"."focus_session"."finished_at" is not null;