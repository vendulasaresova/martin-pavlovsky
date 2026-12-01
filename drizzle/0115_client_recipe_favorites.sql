-- A client's saved recipes (the heart on a recipe), used as the "Oblíbené"
-- filter on the Recepty page. One row per client and recipe.
CREATE TABLE IF NOT EXISTS "client_recipe_favorites" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "client_id" uuid NOT NULL REFERENCES "clients"("id") ON DELETE cascade,
  "recipe_id" uuid NOT NULL REFERENCES "nutrition_recipe_library"("id") ON DELETE cascade,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "client_recipe_favorites_client_recipe_unique" UNIQUE ("client_id", "recipe_id")
);--> statement-breakpoint
ALTER TABLE "client_recipe_favorites" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "client_recipe_favorites_select_client" ON "client_recipe_favorites" AS PERMISSIVE FOR SELECT TO "authenticated" USING (client_id = current_client_id());--> statement-breakpoint
CREATE POLICY "client_recipe_favorites_insert_client" ON "client_recipe_favorites" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (client_id = current_client_id());--> statement-breakpoint
CREATE POLICY "client_recipe_favorites_delete_client" ON "client_recipe_favorites" AS PERMISSIVE FOR DELETE TO "authenticated" USING (client_id = current_client_id());
