CREATE TABLE "copied_clips" (
	"id" text PRIMARY KEY NOT NULL,
	"entry_id" text NOT NULL,
	"user_id" text NOT NULL,
	"role" text NOT NULL,
	"r2_key" text NOT NULL,
	"content_type" text NOT NULL,
	"duration_ms" integer NOT NULL,
	"size_bytes" integer NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "entries" ADD COLUMN "copied_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "entries" ADD COLUMN "copied_from_entry_id" text;--> statement-breakpoint
ALTER TABLE "entries" ADD COLUMN "shared_by_user_id" text;--> statement-breakpoint
ALTER TABLE "entries" ADD COLUMN "shared_by_name" text;--> statement-breakpoint
ALTER TABLE "entries" ADD COLUMN "shared_story" text;--> statement-breakpoint
ALTER TABLE "entries" ADD COLUMN "added_story" text;--> statement-breakpoint
ALTER TABLE "share_recipients" ADD COLUMN "claimed_user_id" text;--> statement-breakpoint
ALTER TABLE "share_recipients" ADD COLUMN "claimed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "share_sets" ADD COLUMN "claimed_user_id" text;--> statement-breakpoint
ALTER TABLE "share_sets" ADD COLUMN "claimed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "copied_clips" ADD CONSTRAINT "copied_clips_entry_id_entries_id_fk" FOREIGN KEY ("entry_id") REFERENCES "public"."entries"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "copied_clips" ADD CONSTRAINT "copied_clips_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "copied_clips_entry_idx" ON "copied_clips" USING btree ("entry_id","role","position");--> statement-breakpoint
ALTER TABLE "entries" ADD CONSTRAINT "entries_copied_from_entry_id_entries_id_fk" FOREIGN KEY ("copied_from_entry_id") REFERENCES "public"."entries"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "entries" ADD CONSTRAINT "entries_shared_by_user_id_users_id_fk" FOREIGN KEY ("shared_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "share_recipients" ADD CONSTRAINT "share_recipients_claimed_user_id_users_id_fk" FOREIGN KEY ("claimed_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "share_sets" ADD CONSTRAINT "share_sets_claimed_user_id_users_id_fk" FOREIGN KEY ("claimed_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "entries_user_copied_from_idx" ON "entries" USING btree ("user_id","copied_from_entry_id") WHERE "entries"."copied_from_entry_id" is not null;