LOCK TABLE "legacy_wordle_result" IN ACCESS EXCLUSIVE MODE;
--> statement-breakpoint
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM "legacy_wordle_result") THEN
        RAISE EXCEPTION 'Transfer the legacy Wordle archive to the games API before removing the website table.';
    END IF;
END $$;
--> statement-breakpoint
DROP TABLE "legacy_wordle_result";
