"use client";

import { useRef, useState } from "react";

import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/design-system/molecules/combobox";

type RpeOption = { value: string; label: string; description: string };

// RPE (rate of perceived exertion) — a fixed 10-point effort scale, same
// vocabulary every strength-training program uses. `label` is deliberately
// just the number: it's what the closed field shows once picked (see
// ComboboxInput's default "show the selected item's label" behavior, same
// as ExercisePicker's cvik name) — the fuller explanation only shows up
// while browsing the open list, as each item's own rendered children.
const RPE_OPTIONS: RpeOption[] = [
  {
    value: "10",
    label: "10",
    description: "Maximální úsilí: nula opakování v rezervě (naprosté selhání).",
  },
  {
    value: "9",
    label: "9",
    description: "Zvládl(a) bys udělat ještě 1 čisté opakování.",
  },
  {
    value: "8",
    label: "8",
    description: "Zvládl(a) bys udělat ještě asi 2 čistá opakování.",
  },
  {
    value: "7",
    label: "7",
    description:
      "Zvládl(a) bys udělat ještě asi 3 čistá opakování (pohyb zůstává rychlý a silový).",
  },
  {
    value: "6",
    label: "6",
    description: "Střední úsilí: zvládl(a) bys ještě 4 opakování.",
  },
  {
    value: "5",
    label: "5 a méně",
    description: "Zahřátí nebo lehká regenerační práce.",
  },
];

function findRpeOption(value: string) {
  return RPE_OPTIONS.find((option) => option.value === value) ?? null;
}

// The searchable dropdown itself — same Combobox component and interaction
// as ExercisePicker (search/browse, pick, done), just backed by this fixed
// list instead of the shared exercise_library catalogue. Purely
// presentational: the two callers below own the actual value/submit logic.
function RpeCombobox({
  value,
  onChange,
  className,
  label = "RPE",
}: {
  label?: string;
  value: RpeOption | null;
  onChange: (option: RpeOption) => void;
  className?: string;
}) {
  return (
    <Combobox
      items={RPE_OPTIONS}
      value={value}
      isItemEqualToValue={(a, b) => a.value === b.value}
      onValueChange={(item) => item && onChange(item)}
    >
      <ComboboxInput aria-label={label} placeholder="RPE" className={className} />
      <ComboboxContent>
        <ComboboxEmpty>Nenalezeno.</ComboboxEmpty>
        <ComboboxList>
          {(option: RpeOption) => (
            <ComboboxItem key={option.value} value={option}>
              <div className="flex flex-col">
                <span className="font-medium">RPE {option.label}</span>
                <span className="text-xs text-muted-foreground">{option.description}</span>
              </div>
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}

// Single-value RPE field ("single" mode) — picking an item submits the
// surrounding form immediately (same spirit as the auto-submitting reps/
// rest fields next to it), via a hidden input so the row's
// <form action={updateTrainingSet}> still reads a plain "rpeFrom" field.
export function RpeSelectField({
  name,
  defaultValue,
  className,
}: {
  name: string;
  defaultValue: string;
  className?: string;
}) {
  const [selected, setSelected] = useState<RpeOption | null>(() => findRpeOption(defaultValue));
  const hiddenInputRef = useRef<HTMLInputElement>(null);

  return (
    <>
      <input type="hidden" ref={hiddenInputRef} name={name} value={selected?.value ?? ""} readOnly />
      <RpeCombobox
        value={selected}
        onChange={(option) => {
          setSelected(option);
          requestAnimationFrame(() => hiddenInputRef.current?.form?.requestSubmit());
        }}
        className={className}
      />
    </>
  );
}

// Two-value RPE field ("range" mode) — od/do. Both bounds' state lives here,
// in one place, instead of two independent RpeSelectField instances each
// managing (and submitting) their own hidden input: picking either bound
// used to risk submitting with the *other* bound's value momentarily stale
// (each instance only knows its own selection), which is exactly why the
// horní hodnota (rpeTo) wasn't reliably cascading the same way the dolní
// hranice (rpeFrom) already did. One shared pair of state + one shared
// submit trigger means every submit always carries both bounds' current
// values together, symmetric either way.
export function RpeRangeFields({
  nameFrom,
  nameTo,
  defaultFrom,
  defaultTo,
  className,
}: {
  nameFrom: string;
  nameTo: string;
  defaultFrom: string;
  defaultTo: string;
  className?: string;
}) {
  const [from, setFrom] = useState<RpeOption | null>(() => findRpeOption(defaultFrom));
  const [to, setTo] = useState<RpeOption | null>(() => findRpeOption(defaultTo));
  const hiddenFromRef = useRef<HTMLInputElement>(null);

  function submit() {
    requestAnimationFrame(() => hiddenFromRef.current?.form?.requestSubmit());
  }

  return (
    <>
      <input type="hidden" ref={hiddenFromRef} name={nameFrom} value={from?.value ?? ""} readOnly />
      <input type="hidden" name={nameTo} value={to?.value ?? ""} readOnly />
      <RpeCombobox
        label="RPE od"
        value={from}
        onChange={(option) => {
          setFrom(option);
          submit();
        }}
        className={className}
      />
      <span className="text-xs text-muted-foreground">–</span>
      <RpeCombobox
        label="RPE do"
        value={to}
        onChange={(option) => {
          setTo(option);
          submit();
        }}
        className={className}
      />
    </>
  );
}
