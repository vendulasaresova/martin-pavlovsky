-- Custom SQL migration file, put your code below! --

-- Shared cvik catalogue for the training-plan exercise combobox — same
-- open-RLS shape as nutrition_foods (grown in place, no delete policy to
-- avoid FK-restrict headaches).
CREATE TABLE "exercise_library" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"muscle_group" text NOT NULL,
	"equipment" text NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
ALTER TABLE "exercise_library" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "exercise_library_select_authenticated" ON "exercise_library" AS PERMISSIVE FOR SELECT TO "authenticated" USING (true);--> statement-breakpoint
CREATE POLICY "exercise_library_insert_authenticated" ON "exercise_library" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (true);--> statement-breakpoint
CREATE POLICY "exercise_library_update_authenticated" ON "exercise_library" AS PERMISSIVE FOR UPDATE TO "authenticated" USING (true) WITH CHECK (true);
