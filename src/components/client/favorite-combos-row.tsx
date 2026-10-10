"use client";

import { Star, X } from "lucide-react";

import { deleteFavoriteCombo } from "@/app/client/actions";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import type { FavoriteCombo } from "@/lib/db/queries/nutrition";

// Shown above the meal's food tables once the client has saved at least one
// combo (see saveFavoriteCombo, client/actions.ts) — each one a quick
// shortcut back to a selection they already worked out, instead of
// re-deriving it from the tables every time.
export function FavoriteCombosRow({
  favorites,
  onApply,
  applyingId,
}: {
  favorites: FavoriteCombo[];
  onApply: (favorite: FavoriteCombo) => void;
  applyingId: string | null;
}) {
  if (favorites.length === 0) return null;

  return (
    <div className="flex flex-col gap-2">
      <h2 className="text-sm font-medium text-muted-foreground">Moje oblíbené</h2>
      <div className="flex flex-wrap gap-2">
        {favorites.map((favorite) => (
          <div
            key={favorite.id}
            className="flex items-center gap-1 rounded-full border border-border bg-card py-1 pr-1.5 pl-3 text-sm"
          >
            <button
              type="button"
              onClick={() => onApply(favorite)}
              disabled={applyingId === favorite.id}
              title={favorite.note ?? undefined}
              className="flex items-center gap-1.5 disabled:opacity-60"
            >
              <Star className="size-3.5 shrink-0 text-wine" strokeWidth={1.75} />
              {favorite.name}
            </button>
            <ConfirmDialog
              trigger={
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  className="shrink-0 rounded-full"
                />
              }
              title="Smazat tuto oblíbenou kombinaci?"
              confirmLabel="Smazat"
              onConfirm={async () => {
                await deleteFavoriteCombo(favorite.id);
              }}
            >
              <X className="size-3" />
            </ConfirmDialog>
          </div>
        ))}
      </div>
    </div>
  );
}
