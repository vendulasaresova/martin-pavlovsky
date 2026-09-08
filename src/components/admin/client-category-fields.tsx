"use client";

import { useState } from "react";

import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox";
import { Label } from "@/components/ui/label";
import { BOOKING_CATEGORY_LABELS } from "@/lib/constants";
import type { BookingCategory } from "@/lib/db/queries/availability";
import { SERVICE_ICONS } from "@/lib/service-icons";
import { cn } from "@/lib/utils";

const BLOCK_VALUE = "block";

type ClientOption = { value: string; label: string };

const CATEGORY_OPTIONS = Object.entries(BOOKING_CATEGORY_LABELS) as [
  BookingCategory,
  string,
][];

// Split "klient / kategorie" into two dependent fields: a searchable client
// combobox (there can be a lot of clients) and — once a client is picked —
// which category this session is (icon buttons, not a specific service:
// createEvent resolves the exact service_type_id/assignment server-side
// from whichever of the client's active assignments matches). Categories
// the client has no active assignment for are disabled rather than hidden,
// so the picker stays a fixed, recognizable 3-button row.
export function ClientCategoryFields({
  assignments,
}: {
  assignments: {
    clientId: string;
    clientName: string;
    serviceCategory: string;
  }[];
}) {
  const clientOptions: ClientOption[] = [
    { value: BLOCK_VALUE, label: "Blokace (bez klienta)" },
    ...Array.from(
      new Map(assignments.map((a) => [a.clientId, a.clientName]))
    ).map(([clientId, clientName]) => ({ value: clientId, label: clientName })),
  ];

  const [selectedClient, setSelectedClient] = useState<ClientOption | null>(
    clientOptions[0]
  );
  const [category, setCategory] = useState<BookingCategory | "">("");

  const isBlock = !selectedClient || selectedClient.value === BLOCK_VALUE;
  const categoriesForClient = new Set(
    assignments
      .filter((a) => a.clientId === selectedClient?.value)
      .map((a) => a.serviceCategory)
  );

  return (
    <>
      <input
        type="hidden"
        name="clientId"
        value={isBlock ? BLOCK_VALUE : (selectedClient?.value ?? BLOCK_VALUE)}
      />
      <input type="hidden" name="category" value={category} />

      <div className="flex flex-col gap-1.5">
        <Label>Klient</Label>
        <Combobox
          items={clientOptions}
          value={selectedClient}
          isItemEqualToValue={(a, b) => a.value === b.value}
          onValueChange={(next) => {
            setSelectedClient(next);
            setCategory("");
          }}
        >
          <ComboboxInput placeholder="Vyberte klienta" className="w-full" />
          <ComboboxContent>
            <ComboboxEmpty>Žádný klient nenalezen.</ComboboxEmpty>
            <ComboboxList>
              {(item: ClientOption) => (
                <ComboboxItem key={item.value} value={item}>
                  {item.label}
                </ComboboxItem>
              )}
            </ComboboxList>
          </ComboboxContent>
        </Combobox>
      </div>

      {!isBlock && (
        <div className="flex flex-col gap-1.5">
          <Label>Kategorie</Label>
          <div className="flex gap-2">
            {CATEGORY_OPTIONS.map(([value, label]) => {
              const Icon = SERVICE_ICONS[value];
              const available = categoriesForClient.has(value);
              return (
                <button
                  key={value}
                  type="button"
                  disabled={!available}
                  onClick={() => setCategory(value)}
                  title={available ? undefined : "Klient nemá tuto službu aktivní"}
                  className={cn(
                    "flex flex-1 flex-col items-center gap-1 rounded-lg border px-2 py-2 text-xs transition-colors disabled:cursor-not-allowed disabled:opacity-40",
                    category === value
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border hover:bg-muted"
                  )}
                >
                  <Icon className="size-4" strokeWidth={1.75} />
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
}
