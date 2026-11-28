CREATE TABLE "legacy_wordle_user" (
	"id" integer PRIMARY KEY NOT NULL,
	"username" text NOT NULL,
	"email" text NOT NULL,
	"linked_user_id" text,
	"link_updated_by" text,
	"link_updated_at" timestamp with time zone,
	CONSTRAINT "legacy_wordle_user_positive_id" CHECK ("legacy_wordle_user"."id" > 0)
);
--> statement-breakpoint
ALTER TABLE "legacy_wordle_user" ADD CONSTRAINT "legacy_wordle_user_linked_user_id_user_id_fk" FOREIGN KEY ("linked_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "legacy_wordle_user" ADD CONSTRAINT "legacy_wordle_user_link_updated_by_user_id_fk" FOREIGN KEY ("link_updated_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;