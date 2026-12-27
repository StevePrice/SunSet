ALTER TABLE "entries" ADD COLUMN "responses_seen_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "entries" ADD COLUMN "response_card_closed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "share_sets" ADD COLUMN "replies_seen_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "share_sets" ADD COLUMN "reply_card_closed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "response_emails" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "response_email_asked_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "response_email_sent_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "response_emails_through" timestamp with time zone;--> statement-breakpoint
-- Everything that came in before today counts as seen, so nobody opens the Journal to a pile of
-- "new" cards for old reactions. New sunsets and sets start with null: all their responses are new.
UPDATE "entries" SET "responses_seen_at" = now();--> statement-breakpoint
UPDATE "share_sets" SET "replies_seen_at" = now();
