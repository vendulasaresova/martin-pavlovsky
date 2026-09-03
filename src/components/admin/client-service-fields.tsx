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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const BLOCK_VALUE = "block";

type ClientOption = { value: string; label: string };

// Split "klient / služba" into two dependent fields: a searchable client
// combobox (there can be a lot of clients) and a plain service select whose
// options narrow to that client's active assignments. Both still resolve to
// a single assignmentId hidden input, since that's what createEvent expects.
export function ClientServiceFields({
  assignments,
}: {
  assignments: {
    assignmentId: string;
    clientId: string;
    clientName: string;
    serviceTypeId: string;
    serviceName: string;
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
  const [assignmentId, setAssignmentId] = useState(BLOCK_VALUE);

  const isBlock = selectedClient?.value === BLOCK_VALUE;
  const servicesForClient = assignments.filter(
    (a) => a.clientId === selectedClient?.value
  );

  return (
    <>
      <input type="hidden" name="assignmentId" value={assignmentId} />

      <div className="flex flex-col gap-1.5">
        <Label>Klient</Label>
        <Combobox
          items={clientOptions}
          value={selectedClient}
          isItemEqualToValue={(a, b) => a.value === b.value}
          onValueChange={(next) => {
            setSelectedClient(next);
            setAssignmentId(!next || next.value === BLOCK_VALUE ? BLOCK_VALUE : "");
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
          <Label>Služba</Label>
          <Select
            items={servicesForClient.map((a) => ({
              value: a.assignmentId,
              label: a.serviceName,
            }))}
            value={assignmentId || undefined}
            onValueChange={(v) => setAssignmentId(v ?? "")}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Vyberte službu" />
            </SelectTrigger>
            <SelectContent>
              {servicesForClient.map((a) => (
                <SelectItem key={a.assignmentId} value={a.assignmentId}>
                  {a.serviceName}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
    </>
  );
}
