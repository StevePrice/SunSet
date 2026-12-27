CREATE TABLE "explore_posts" (
	"id" text PRIMARY KEY NOT NULL,
	"entry_id" text NOT NULL,
	"user_id" text NOT NULL,
	"with_story" boolean NOT NULL,
	"status" text NOT NULL,
	"hold_reason" text,
	"people_confirmed_at" timestamp with time zone,
	"look_again_at" timestamp with time zone,
	"posted_at" timestamp with time zone,
	"reactions_seen_at" timestamp with time zone,
	"reaction_card_closed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "explore_posts_entry_id_unique" UNIQUE("entry_id")
);
--> statement-breakpoint
CREATE TABLE "explore_reactions" (
	"post_id" text NOT NULL,
	"user_id" text NOT NULL,
	"kind" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "explore_reactions_post_id_user_id_kind_pk" PRIMARY KEY("post_id","user_id","kind")
);
--> statement-breakpoint
ALTER TABLE "entries" ADD COLUMN "child_check" text;--> statement-breakpoint
ALTER TABLE "entries" ADD COLUMN "child_checked_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "explore_posts" ADD CONSTRAINT "explore_posts_entry_id_entries_id_fk" FOREIGN KEY ("entry_id") REFERENCES "public"."entries"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "explore_posts" ADD CONSTRAINT "explore_posts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "explore_reactions" ADD CONSTRAINT "explore_reactions_post_id_explore_posts_id_fk" FOREIGN KEY ("post_id") REFERENCES "public"."explore_posts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "explore_reactions" ADD CONSTRAINT "explore_reactions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "explore_posts_live_idx" ON "explore_posts" USING btree ("posted_at" DESC NULLS LAST) WHERE "explore_posts"."status" = 'live';