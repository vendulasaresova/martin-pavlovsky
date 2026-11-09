"use client";

import { useMemo, useState } from "react";

import { ShowMoreList } from "@/design-system/molecules/show-more-list";
import { Badge } from "@/design-system/atoms/badge";
import { FilterBar, FilterSelect } from "@/design-system/molecules/filter-bar";
import { SectionHeader } from "@/design-system/molecules/section-header";
import type { PaymentWithClient } from "@/lib/db/queries/payments";
import { formatCzechDayMonth } from "@/lib/date";
import {
  PAYMENT_STATUS_LABEL,
  PAYMENT_STATUS,
} from "@/lib/payment-source-label";
import { EmptyState } from "@/design-system/molecules/empty-state";
import { StatusBadge } from "@/design-system/molecules/status-badge";
import { ListItem } from "@/design-system/molecules/list-item";
import { formatPrice } from "@/lib/price";

const MONTH_NAMES = [
  "Leden",
  "Únor",
  "Březen",
  "Duben",
  "Květen",
  "Červen",
  "Červenec",
  "Srpen",
  "Září",
  "Říjen",
  "Listopad",
  "Prosinec",
];

const ALL_SERVICES = "všechny";
const YEAR_ALL = "all";
const MONTH_ALL = "all";

// Same "Server Component can't hand ShowMoreList a renderItem closure"
// reason as BookingOrdersHistory — pulled out so the Platby za služby
// section on the Platby page still gets the shared "a few, then Zobrazit
// další" shape. Imports the labels from lib/payment-source-label.ts, not
// lib/db/queries/payments.ts — that one pulls in next/headers, which a
// "use client" file can't import a real (non-type) export from.
//
// Two filters: a specific service name, then a
// rok/měsíc — a client might have been around for years, and "dohledat
// každý rok" needs every year pickable, not just ones a payment happens to
// already exist in. All in local state, not URL params — this is a
// within-page refinement of an already-loaded list, not a view worth
// bookmarking.
export function PaymentHistoryList({
  title,
  payments,
}: {
  title: string;
  payments: PaymentWithClient[];
}) {
  const [service, setService] = useState<string>(ALL_SERVICES);
  const [year, setYear] = useState<string>(YEAR_ALL);
  const [monthIndex, setMonthIndex] = useState<string>(MONTH_ALL);

  // Captured once rather than read directly during render (`new Date()` is
  // impure) — same pattern as ClientMeetingsPanel's own `now`.
  const [now] = useState(() => new Date());

  const serviceNames = useMemo(
    () =>
      Array.from(new Set(payments.map((p) => p.serviceName))).sort((a, b) =>
        a.localeCompare(b, "cs"),
      ),
    [payments],
  );

  // Every year a payment actually landed in, plus the current one even
  // before anything has — so "2026" is pickable on day one, not only once
  // a first payment exists to derive it from.
  const years = useMemo(() => {
    const set = new Set(
      payments.map((p) => new Date(p.createdAt).getFullYear()),
    );
    set.add(now.getFullYear());
    return Array.from(set).sort((a, b) => b - a);
  }, [payments, now]);

  // Falls back to "all" if the picked service name ever disappears from
  // serviceNames, instead of filtering by a selection the dropdown no
  // longer shows.
  const effectiveService = serviceNames.includes(service)
    ? service
    : ALL_SERVICES;

  const visible = useMemo(() => {
    return payments.filter((p) => {
      if (
        effectiveService !== ALL_SERVICES &&
        p.serviceName !== effectiveService
      )
        return false;
      if (year === YEAR_ALL) return true;
      const d = new Date(p.createdAt);
      if (d.getFullYear() !== Number(year)) return false;
      if (monthIndex === MONTH_ALL) return true;
      return d.getMonth() === Number(monthIndex);
    });
  }, [payments, effectiveService, year, monthIndex]);

  const earnedCents = useMemo(
    () =>
      visible
        .filter((p) => p.status === "succeeded")
        .reduce((sum, p) => sum + p.amountCents, 0),
    [visible],
  );

  return (
    <div className="flex flex-col gap-3">
      <SectionHeader
        title={title}
        action={
          <FilterBar aria-label="Filtr plateb">
            <FilterSelect
              label="Služba"
              allValue={ALL_SERVICES}
              value={effectiveService}
              onValueChange={setService}
              options={[
                { value: ALL_SERVICES, label: "Všechny" },
                ...serviceNames.map((name) => ({ value: name, label: name })),
              ]}
            />
            <FilterSelect
              label="Období"
              allValue={YEAR_ALL}
              value={year}
              onValueChange={(v) => {
                setYear(v);
                setMonthIndex(MONTH_ALL);
              }}
              options={[
                { value: YEAR_ALL, label: "Vše" },
                ...years.map((y) => ({ value: String(y), label: String(y) })),
              ]}
            />
            {/* Hidden, not disabled, until a year is picked: a month on its own means nothing. */}
            {year !== YEAR_ALL && (
              <FilterSelect
                label="Měsíc"
                allValue={MONTH_ALL}
                value={monthIndex}
                onValueChange={setMonthIndex}
                options={[
                  { value: MONTH_ALL, label: "Celý rok" },
                  ...MONTH_NAMES.map((name, i) => ({
                    value: String(i),
                    label: name,
                  })),
                ]}
              />
            )}
          </FilterBar>
        }
      />

      {year !== YEAR_ALL && (
        <p className="text-sm text-muted-foreground">
          Vyděláno{" "}
          {monthIndex === MONTH_ALL ? `v roce ${year}` : `za vybraný měsíc`}:{" "}
          <span className="font-medium text-foreground">
            {formatPrice(earnedCents, "CZK")}
          </span>
        </p>
      )}

      {visible.length === 0 ? (
        <EmptyState>Žádná platba neodpovídá filtru.</EmptyState>
      ) : (
        <ShowMoreList
          history
          items={visible}
          initialCount={3}
          itemList="divided"
          renderItem={(payment) => (
            // Every row here is already settled — same muted "this
            // part's done" treatment past termíny get elsewhere
            // (event-row.tsx, BookingOrdersHistory's faded cards above),
            // not conditional on status since this list has no
            // pending/actionable rows at all.
            <ListItem
              key={payment.id}
              muted
              href={
                payment.clientId
                  ? `/admin/clients/${payment.clientId}`
                  : undefined
              }
              title={payment.clientName}
              meta={<Badge variant="outline">{payment.serviceName}</Badge>}
              description={formatCzechDayMonth(new Date(payment.createdAt))}
              trailing={
                <>
                  <span className="text-sm font-medium tabular-nums">
                    {formatPrice(payment.amountCents, payment.currency)}
                  </span>
                  <StatusBadge status={PAYMENT_STATUS[payment.status]}>
                    {PAYMENT_STATUS_LABEL[payment.status]}
                  </StatusBadge>
                </>
              }
            />
          )}
        />
      )}
    </div>
  );
}
