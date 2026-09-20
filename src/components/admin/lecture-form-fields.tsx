import Image from "next/image";

import { FormSelect } from "@/components/admin/form-select";
import { TimePickerField } from "@/components/admin/time-picker-field";
import { DatePickerField } from "@/components/date-picker-field";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { dateKeyLocal, formatCzechTime } from "@/lib/date";
import type { Lecture } from "@/lib/db/queries/lectures";

const TYPE_OPTIONS = [
  { value: "prednaska", label: "Přednáška" },
  { value: "workshop", label: "Workshop" },
];

// Shared field body for both the create (new/page.tsx) and edit
// ([id]/page.tsx) forms — the surrounding page (header, back link, form
// action, submit/delete buttons) differs enough between the two that only
// the fields themselves are worth sharing, same call this codebase already
// makes for e.g. AddEventDialog vs EventDetailsDialog not sharing a form.
export function LectureFormFields({ lecture }: { lecture?: Lecture }) {
  return (
    <>
      <div className="flex flex-col gap-1.5">
        <Label>Typ</Label>
        <FormSelect
          name="type"
          placeholder="Vyber typ"
          options={TYPE_OPTIONS}
          defaultValue={lecture?.type}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="title">Název (co)</Label>
        <Input id="title" name="title" defaultValue={lecture?.title} required />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="location">Místo (kde)</Label>
        <Input id="location" name="location" defaultValue={lecture?.location} required />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="description">Popis (jak)</Label>
        <Textarea
          id="description"
          name="description"
          defaultValue={lecture?.description ?? ""}
          placeholder="Co bude náplní, jak to probíhá…"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="takeaways">Co si odneseš (nepovinné)</Label>
        <Textarea
          id="takeaways"
          name="takeaways"
          rows={4}
          defaultValue={lecture?.takeaways.join("\n") ?? ""}
          placeholder={"Jedna věc na řádek, např.:\nJak si sestavit jídelníček bez počítání kalorií\nCo dělat, když dieta přestane fungovat"}
        />
        <p className="text-xs text-muted-foreground">
          Zobrazí se jako seznam na veřejné stránce přednášky. Jeden řádek = jedna věc.
        </p>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label>Datum (kdy)</Label>
        <DatePickerField
          name="date"
          defaultValue={lecture ? dateKeyLocal(lecture.startsAt) : undefined}
        />
      </div>

      <div className="flex flex-col gap-4 sm:flex-row">
        <div className="flex flex-1 flex-col gap-1.5">
          <Label>Začátek</Label>
          <TimePickerField
            name="startTime"
            defaultValue={lecture ? formatCzechTime(lecture.startsAt) : undefined}
          />
        </div>
        <div className="flex flex-1 flex-col gap-1.5">
          <Label>Konec (nepovinné)</Label>
          <TimePickerField
            name="endTime"
            defaultValue={lecture?.endsAt ? formatCzechTime(lecture.endsAt) : undefined}
          />
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="priceCzk">Cena v Kč (za kolik — prázdné = zdarma)</Label>
        <Input
          id="priceCzk"
          name="priceCzk"
          type="number"
          min="0"
          step="1"
          defaultValue={lecture?.priceCents != null ? lecture.priceCents / 100 : undefined}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="photo">Fotka</Label>
        {lecture?.imageUrl && (
          <Image
            src={lecture.imageUrl}
            alt=""
            width={640}
            height={200}
            className="h-32 w-full rounded-lg object-cover"
          />
        )}
        <Input id="photo" name="photo" type="file" accept="image/jpeg,image/png,image/webp,image/gif" />
        {lecture?.imageUrl && (
          <p className="text-xs text-muted-foreground">
            Necháš-li prázdné, stávající fotka zůstane.
          </p>
        )}
      </div>

      <label className="flex w-fit items-center gap-2 text-sm">
        <Checkbox name="isPublished" defaultChecked={lecture?.isPublished} />
        Zveřejněno (jinak koncept, nikde se nezobrazí)
      </label>
    </>
  );
}
