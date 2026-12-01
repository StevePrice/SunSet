ALTER TABLE "entries" ADD COLUMN "photo_clues" text;--> statement-breakpoint
ALTER TABLE "entries" ADD COLUMN "sky_average" numeric(4, 2);--> statement-breakpoint
ALTER TABLE "entries" ADD COLUMN "sky_level" smallint;--> statement-breakpoint
ALTER TABLE "entries" ADD COLUMN "moment" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "entries" ADD COLUMN "moment_reason" text;--> statement-breakpoint
ALTER TABLE "entries" ADD COLUMN "moment_label" text;--> statement-breakpoint
ALTER TABLE "entries" ADD COLUMN "moment_source" text;--> statement-breakpoint
ALTER TABLE "entries" ADD COLUMN "moment_checked_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "entries" ADD COLUMN "level" smallint;--> statement-breakpoint
ALTER TABLE "entries" ADD COLUMN "level_source" text DEFAULT 'worked_out' NOT NULL;--> statement-breakpoint
ALTER TABLE "entries" ADD COLUMN "once_called_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "entries" ADD COLUMN "level_seen" smallint;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "first_level_entry_id" text;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "how_levels_tapped_at" timestamp with time zone;--> statement-breakpoint
-- Sunsets saved before rarity levels get their sky level from their stored scores (scorer v2.1),
-- with the starting cut-offs 6.0 / 7.5 / 9.0. No reveal for these: level_seen = level. The moment
-- check runs on those with a story or names afterwards (Admin → Check moments).
UPDATE entries e SET
	sky_average = s.composite,
	sky_level = CASE WHEN s.composite >= 9.0 THEN 3 WHEN s.composite >= 7.5 THEN 2 WHEN s.composite >= 6.0 THEN 1 ELSE 0 END,
	level = CASE WHEN s.composite >= 9.0 THEN 3 WHEN s.composite >= 7.5 THEN 2 WHEN s.composite >= 6.0 THEN 1 ELSE 0 END,
	level_seen = CASE WHEN s.composite >= 9.0 THEN 3 WHEN s.composite >= 7.5 THEN 2 WHEN s.composite >= 6.0 THEN 1 ELSE 0 END
FROM entry_scores s
WHERE s.entry_id = e.id AND s.scorer_version = 'v2.1' AND s.status = 'done' AND s.composite IS NOT NULL;
