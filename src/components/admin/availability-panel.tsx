import { format } from "date-fns";
import { cs } from "date-fns/locale";

import { deleteAvailabilityWindow } from "@/app/admin/actions";
import { AddAvailabilityWindowForm } from "@/components/admin/add-availability-window-form";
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

const CATEGORY_COUNT = Object.keys(BOOKING_CATEGORY_LABELS).length;

function formatTime(value: string) {
  return value.slice(0, 5);
}

type Window = Awaited<ReturnType<typeof getAvailabilityWindows>>[number];

// Extra detail shown after the time range — interval (if not every single
// week), end date (if the block doesn't repeat forever), and which
// categories it's for (if not all of them). Omitted entirely when none of
// that applies, so a plain "every week, forever, for everything" block
// still reads as just a time range.
function extraDetails(w: Window): string[] {
  const parts: string[] = [];
  if (w.recurrenceUnit === "week" && w.intervalWeeks > 1) {
    parts.push(`každé ${w.intervalWeeks} týdny`);
  }
  if (w.endDate) {
    parts.push(
      `do ${format(new Date(`${w.endDate}T00:00:00`), "d. M. yyyy", { locale: cs })}`
    );
  }
  if (w.categories.length < CATEGORY_COUNT) {
    parts.push(
      w.categories.map((c: BookingCategory) => BOOKING_CATEGORY_LABELS[c]).join(", ")
    );
  }
  return parts;
}

function WindowPill({ w }: { w: Window }) {
  const details = extraDetails(w);
  return (
    <form action={deleteAvailabilityWindow.bind(null, w.id)}>
      <button
        type="submit"
        className="group flex items-center gap-1.5 rounded-full border border-border bg-secondary px-2.5 py-1 text-xs hover:bg-destructive/10 hover:text-destructive"
      >
        {formatTime(w.startTime)}–{formatTime(w.endTime)}
        {details.length > 0 && (
          <span className="text-muted-foreground group-hover:text-destructive/70">
            · {details.join(" · ")}
          </span>
        )}
        <span className="text-muted-foreground group-hover:text-destructive">
          ✕
        </span>
      </button>
    </form>
  );
}

export function AvailabilityPanel({
  windows,
  loadError,
}: {
  windows: Awaited<ReturnType<typeof getAvailabilityWindows>>;
  loadError: string | null;
}) {
  const dailyWindows = windows.filter((w) => w.recurrenceUnit === "day");
  const weeklyWindows = windows.filter((w) => w.recurrenceUnit === "week");

  return (
    <div className="flex flex-col gap-4 rounded-2xl p-4 ring-1 ring-foreground/10">
      <div>
        <h2 className="font-medium tracking-tight">Dostupnost</h2>
        <p className="text-xs text-muted-foreground">
          Volné bloky pro rezervace tréninků, konzultací a masáží na webu — u
          každého jde vybrat, na co platí a jak se opakuje.
        </p>
      </div>

      {loadError && (
        <p className="rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive">
          {loadError}
        </p>
      )}

      <AddAvailabilityWindowForm />

      <div className="flex flex-col gap-3">
        {dailyWindows.length > 0 && (
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-muted-foreground">
              Denně
            </span>
            <div className="flex flex-wrap gap-1.5">
              {dailyWindows.map((w) => (
                <WindowPill key={w.id} w={w} />
              ))}
            </div>
          </div>
        )}

        {WEEKDAYS.map((day) => {
          const dayWindows = weeklyWindows.filter((w) => w.weekday === day.value);
          if (dayWindows.length === 0) return null;

          return (
            <div key={day.value} className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-muted-foreground">
                {day.label}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {dayWindows.map((w) => (
                  <WindowPill key={w.id} w={w} />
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
