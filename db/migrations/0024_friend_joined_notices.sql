CREATE TABLE "friend_notices" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"kind" text NOT NULL,
	"friend_user_id" text,
	"friend_name" text NOT NULL,
	"person_name" text NOT NULL,
	"count" integer NOT NULL,
	"photo_entry_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"dismissed_at" timestamp with time zone,
	"not_them_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "friend_emails" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "friend_notices" ADD CONSTRAINT "friend_notices_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "friend_notices" ADD CONSTRAINT "friend_notices_friend_user_id_users_id_fk" FOREIGN KEY ("friend_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "friend_notices" ADD CONSTRAINT "friend_notices_photo_entry_id_entries_id_fk" FOREIGN KEY ("photo_entry_id") REFERENCES "public"."entries"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "friend_notices_user_idx" ON "friend_notices" USING btree ("user_id","created_at" DESC NULLS LAST);