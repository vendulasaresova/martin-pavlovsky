-- The client's own "u mě je to jinak" personal note per food item — see
-- schema.ts's comment on nutritionPlanFoodItems.clientPortionNote. Never
-- touched by the trainer's Dopočítat/portion_note math; only the client's
-- own updateMyClientPortionNote action writes it.

ALTER TABLE nutrition_plan_food_items
  ADD COLUMN client_portion_note text;

CREATE POLICY "nutrition_plan_food_items_update_client" ON nutrition_plan_food_items
  AS PERMISSIVE FOR UPDATE TO "authenticated"
  USING (assignment_id in (
    select id from client_service_assignments where client_id = current_client_id()
  ))
  WITH CHECK (assignment_id in (
    select id from client_service_assignments where client_id = current_client_id()
  ));
