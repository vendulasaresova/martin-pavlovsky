-- "+ Nový plán" archive column — see schema.ts's comment on
-- nutritionPlanMacroHistory.mealSnapshot.

ALTER TABLE nutrition_plan_macro_history
  ADD COLUMN meal_snapshot jsonb;
