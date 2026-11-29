ALTER TABLE "game_preference" DROP CONSTRAINT "game_preference_known_game";--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "rngdle_username" text;--> statement-breakpoint
ALTER TABLE "user" ADD CONSTRAINT "user_rngdle_username_unique" UNIQUE("rngdle_username");--> statement-breakpoint
ALTER TABLE "game_preference" ADD CONSTRAINT "game_preference_known_game" CHECK ("game_preference"."game" in ('wordle', 'la-palabra-del-dia', 'isaaconnect', 'rngdle'));