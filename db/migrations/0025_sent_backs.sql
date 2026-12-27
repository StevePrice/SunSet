CREATE TABLE "sent_backs" (
	"id" text PRIMARY KEY NOT NULL,
	"owner_user_id" text NOT NULL,
	"share_id" text,
	"entry_id" text,
	"visitor_id" text NOT NULL,
	"name" text,
	"photo_r2_key" text,
	"photo_width" integer,
	"photo_height" integer,
	"story_text" text,
	"clip_r2_key" text,
	"clip_content_type" text,
	"clip_duration_ms" integer,
	"clip_size_bytes" integer,
	"transcript" text,
	"taken_at" timestamp with time zone,
	"time_zone" text,
	"sent_at" timestamp with time zone,
	"saved_entry_id" text,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "sent_backs" ADD CONSTRAINT "sent_backs_owner_user_id_users_id_fk" FOREIGN KEY ("owner_user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sent_backs" ADD CONSTRAINT "sent_backs_share_id_shares_id_fk" FOREIGN KEY ("share_id") REFERENCES "public"."shares"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sent_backs" ADD CONSTRAINT "sent_backs_entry_id_entries_id_fk" FOREIGN KEY ("entry_id") REFERENCES "public"."entries"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sent_backs" ADD CONSTRAINT "sent_backs_visitor_id_reaction_visitors_id_fk" FOREIGN KEY ("visitor_id") REFERENCES "public"."reaction_visitors"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sent_backs" ADD CONSTRAINT "sent_backs_saved_entry_id_entries_id_fk" FOREIGN KEY ("saved_entry_id") REFERENCES "public"."entries"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "sent_backs_owner_idx" ON "sent_backs" USING btree ("owner_user_id","sent_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "sent_backs_visitor_idx" ON "sent_backs" USING btree ("visitor_id","sent_at");--> statement-breakpoint
CREATE UNIQUE INDEX "sent_backs_draft_unique" ON "sent_backs" USING btree ("share_id","visitor_id") WHERE "sent_backs"."sent_at" is null;