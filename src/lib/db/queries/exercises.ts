import { createClient } from "@/lib/supabase/server";

export type ExerciseLibraryItem = {
  id: string;
  name: string;
  muscleGroup: string;
  equipment: string;
};

// Shared cvik catalogue behind the training-plan "+ Cvik" combobox (see
// exercise_library in schema.ts) — same read-everything RLS shape as
// getNutritionFoods.
export async function getExerciseLibrary(): Promise<ExerciseLibraryItem[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("exercise_library")
    .select("id, name, muscleGroup:muscle_group, equipment")
    .order("muscle_group", { ascending: true })
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true })
    .returns<ExerciseLibraryItem[]>();

  if (error) throw error;
  return data ?? [];
}
