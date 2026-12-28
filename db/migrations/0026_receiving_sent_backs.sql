CREATE TABLE "sent_back_reactions" (
	"sent_back_id" text NOT NULL,
	"kind" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sent_back_reactions_sent_back_id_kind_pk" PRIMARY KEY("sent_back_id","kind")
);
--> statement-breakpoint
ALTER TABLE "sent_backs" ADD COLUMN "seen_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "sent_backs" ADD COLUMN "notice_closed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "sent_backs" ADD COLUMN "emailed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "sent_back_reactions" ADD CONSTRAINT "sent_back_reactions_sent_back_id_sent_backs_id_fk" FOREIGN KEY ("sent_back_id") REFERENCES "public"."sent_backs"("id") ON DELETE cascade ON UPDATE no action;