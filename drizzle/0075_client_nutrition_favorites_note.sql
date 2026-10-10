-- Optional free-text aside on a saved favorite combo — see schema.ts's
-- comment on clientNutritionFavorites.note.
ALTER TABLE client_nutrition_favorites ADD COLUMN IF NOT EXISTS note text;
