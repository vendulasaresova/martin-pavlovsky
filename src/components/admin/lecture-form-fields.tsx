import Image from "next/image";

import { FormSelect } from "@/design-system/molecules/form-select";
import { TimePickerField } from "@/components/admin/time-picker-field";
import { DatePickerField } from "@/design-system/molecules/date-picker-field";
import { Checkbox } from "@/design-system/atoms/checkbox";
import { Input } from "@/design-system/atoms/input";
import { Textarea } from "@/design-system/atoms/textarea";
import { dateKeyLocal, formatCzechTime } from "@/lib/date";
import type { Lecture } from "@/lib/db/queries/lectures";
import { Field } from "@/design-system/molecules/field";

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
      <Field label="Typ">
        <FormSelect
          name="type"
          placeholder="Vyber typ"
          options={TYPE_OPTIONS}
          defaultValue={lecture?.type}
        />
      </Field>

      <Field label="Název (co)" htmlFor="title">
        <Input id="title" name="title" defaultValue={lecture?.title} required />
      </Field>

      <Field label="Místo (kde)" htmlFor="location">
        <Input id="location" name="location" defaultValue={lecture?.location} required />
      </Field>

      <Field label="Popis (jak)" htmlFor="description">
        <Textarea
          id="description"
          name="description"
          defaultValue={lecture?.description ?? ""}
          placeholder="Co bude náplní, jak to probíhá…"
        />
      </Field>

      <Field label="Co si odneseš (nepovinné)" htmlFor="takeaways">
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
      </Field>

      <Field label="Datum (kdy)">
        <DatePickerField
          name="date"
          defaultValue={lecture ? dateKeyLocal(lecture.startsAt) : undefined}
        />
      </Field>

      <div className="flex flex-col gap-4 sm:flex-row">
        <Field label="Začátek" className="flex-1">
          <TimePickerField
            name="startTime"
            defaultValue={lecture ? formatCzechTime(lecture.startsAt) : undefined}
          />
        </Field>
        <Field label="Konec (nepovinné)" className="flex-1">
          <TimePickerField
            name="endTime"
            defaultValue={lecture?.endsAt ? formatCzechTime(lecture.endsAt) : undefined}
          />
        </Field>
      </div>

      <Field label="Cena v Kč (za kolik — prázdné = zdarma)" htmlFor="priceCzk">
        <Input
          id="priceCzk"
          name="priceCzk"
          type="number"
          min="0"
          step="1"
          defaultValue={lecture?.priceCents != null ? lecture.priceCents / 100 : undefined}
        />
      </Field>

      <Field label="Fotka" htmlFor="photo">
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
      </Field>

      <label className="flex w-fit items-center gap-2 text-sm">
        <Checkbox name="isPublished" defaultChecked={lecture?.isPublished} />
        Zveřejněno (jinak koncept, nikde se nezobrazí)
      </label>
    </>
  );
}
