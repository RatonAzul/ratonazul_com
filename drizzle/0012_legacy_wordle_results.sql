CREATE TABLE "legacy_wordle_result" (
	"id" integer PRIMARY KEY NOT NULL,
	"day" integer NOT NULL,
	"date" date NOT NULL,
	"board" text NOT NULL,
	"score" integer NOT NULL,
	"legacy_user_id" integer NOT NULL,
	"submitted_at" timestamp(6) NOT NULL,
	CONSTRAINT "legacy_wordle_result_positive_ids" CHECK ("legacy_wordle_result"."id" > 0 and "legacy_wordle_result"."day" > 0),
	CONSTRAINT "legacy_wordle_result_score" CHECK ("legacy_wordle_result"."score" between 1 and 7),
	CONSTRAINT "legacy_wordle_result_board" CHECK ("legacy_wordle_result"."board" ~ '^([oix]{5}){1,6}$')
);
--> statement-breakpoint
ALTER TABLE "legacy_wordle_result" ADD CONSTRAINT "legacy_wordle_result_legacy_user_id_legacy_wordle_user_id_fk" FOREIGN KEY ("legacy_user_id") REFERENCES "public"."legacy_wordle_user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "legacy_wordle_result_date_idx" ON "legacy_wordle_result" USING btree ("date");