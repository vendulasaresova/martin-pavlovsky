// Druhy surovin (nutrition_foods.food_group, migration 0113): how the
// client's meal tables and the printed plan group a macro's foods, in this
// order, roughly the way a jídlo is put together. A food without a druh (a
// new catalog entry nobody has assigned yet) goes under "Ostatní" at the end.
export const FOOD_GROUP_ORDER: Record<string, string[]> = {
  Bílkoviny: ["Maso", "Ryby", "Vejce", "Šunka", "Mléčné výrobky", "Sýry", "Rostlinné"],
  Sacharidy: ["Pečivo", "Vločky a müsli", "Přílohy", "Luštěniny", "Ovoce", "Mléčné výrobky"],
  Tuky: ["Oleje a máslo", "Ořechy a semínka", "Sýry a pomazánky", "Ostatní"],
};

export const OTHER_FOOD_GROUP = "Ostatní";

// The order the client picks in (nápověda: bílkoviny → sacharidy → tuky),
// on screen and in print.
export const CLIENT_MACRO_ORDER = ["Bílkoviny", "Sacharidy", "Tuky"];

// Position of a druh within its macro, for sorting; unknown or missing last.
export function foodGroupRank(macro: string, group: string | null): number {
  const index = group ? (FOOD_GROUP_ORDER[macro] ?? []).indexOf(group) : -1;
  return index === -1 ? 999 : index;
}

export function foodGroupLabel(group: string | null): string {
  return group ?? OTHER_FOOD_GROUP;
}
