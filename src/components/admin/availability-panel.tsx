import {
  addAvailabilityWindow,
  deleteAvailabilityWindow,
} from "@/app/admin/actions";
import { FormSelect } from "@/components/admin/form-select";
import { TimePickerField } from "@/components/admin/time-picker-field";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { BOOKING_CATEGORY_LABELS } from "@/lib/constants";
import type {
  BookingCategory,
  getAvailabilityWindows,
} from "@/lib/db/queries/availability";

const WEEKDAYS = [
  { value: 1, label: "Pondělí" },
  { value: 2, label: "Úterý" },
  { value: 3, label: "Středa" },
  { value: 4, label: "Čtvrtek" },
  { value: 5, label: "Pátek" },
  { value: 6, label: "Sobota" },
  { value: 0, label: "Neděle" },
];

const CATEGORY_OPTIONS = Object.entries(BOOKING_CATEGORY_LABELS) as [
  BookingCategory,
  string,
][];

function formatTime(value: string) {
  return value.slice(0, 5);
}

export function AvailabilityPanel({
  windows,
  loadError,
}: {
  windows: Awaited<ReturnType<typeof getAvailabilityWindows>>;
  loadError: string | null;
}) {
  return (
    <div className="flex flex-col gap-4 rounded-2xl p-4 ring-1 ring-foreground/10">
      <div>
        <h2 className="font-medium tracking-tight">Dostupnost</h2>
        <p className="text-xs text-muted-foreground">
          Volné bloky pro rezervace tréninků, konzultací a masáží na webu — u
          každého jde vybrat, na co platí.
        </p>
      </div>

      {loadError && (
        <p className="rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive">
          {loadError}
        </p>
      )}

      <form action={addAvailabilityWindow} className="flex flex-col gap-2">
        <FormSelect
          name="weekday"
          placeholder="Vyberte den"
          className="w-full"
          options={WEEKDAYS.map((day) => ({
            value: String(day.value),
            label: day.label,
          }))}
        />
        <div className="flex flex-col gap-2">
          <div className="flex flex-col gap-1">
            <Label className="text-xs">Od</Label>
            <TimePickerField name="startTime" />
          </div>
          <div className="flex flex-col gap-1">
            <Label className="text-xs">Do</Label>
            <TimePickerField name="endTime" />
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label className="text-xs">Platí na</Label>
          <div className="flex flex-wrap gap-3">
            {CATEGORY_OPTIONS.map(([value, label]) => (
              <label
                key={value}
                className="flex items-center gap-1.5 text-xs"
              >
                <Checkbox name="categories" value={value} defaultChecked />
                {label}
              </label>
            ))}
          </div>
        </div>
        <Button type="submit" size="sm" variant="outline">
          + Přidat blok
        </Button>
      </form>

      <div className="flex flex-col gap-3">
        {WEEKDAYS.map((day) => {
          const dayWindows = windows.filter((w) => w.weekday === day.value);
          if (dayWindows.length === 0) return null;

          return (
            <div key={day.value} className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-muted-foreground">
                {day.label}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {dayWindows.map((w) => (
                  <form
                    key={w.id}
                    action={deleteAvailabilityWindow.bind(null, w.id)}
                  >
                    <button
                      type="submit"
                      className="group flex items-center gap-1.5 rounded-full border border-border bg-secondary px-2.5 py-1 text-xs hover:bg-destructive/10 hover:text-destructive"
                    >
                      {formatTime(w.startTime)}–{formatTime(w.endTime)}
                      {w.categories.length < CATEGORY_OPTIONS.length && (
                        <span className="text-muted-foreground group-hover:text-destructive/70">
                          ·{" "}
                          {w.categories
                            .map((c) => BOOKING_CATEGORY_LABELS[c])
                            .join(", ")}
                        </span>
                      )}
                      <span className="text-muted-foreground group-hover:text-destructive">
                        ✕
                      </span>
                    </button>
                  </form>
                ))}
              </div>
            </div>
          );
        })}
        {windows.length === 0 && !loadError && (
          <p className="text-sm text-muted-foreground">Zatím žádné bloky.</p>
        )}
      </div>
    </div>
  );
}
