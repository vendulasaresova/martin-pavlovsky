"use client";

import { useMemo, useState } from "react";
import Link from "next/link";

import { CategoryFilter, useCategoryFilter } from "@/components/category-filter";
import { ShowMoreList } from "@/components/show-more-list";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { PaymentWithClient } from "@/lib/db/queries/payments";
import { formatCzechDayMonth } from "@/lib/date";
import { PAYMENT_STATUS_LABEL, paymentStatusBadgeVariant } from "@/lib/payment-source-label";

function formatPrice(cents: number, currency: string) {
  return `${(cents / 100).toLocaleString("cs-CZ")} ${currency}`;
}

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
// Three filters, each narrowing the one before: category chips (same
// Trénink/Konzultace/Masáž split as everywhere else in the admin), then a
// specific service name within whatever categories are active, then a
// rok/měsíc — a client might have been around for years, and "dohledat
// každý rok" needs every year pickable, not just ones a payment happens to
// already exist in. All in local state, not URL params — this is a
// within-page refinement of an already-loaded list, not a view worth
// bookmarking, same reasoning as CategoryFilter's other uses.
export function PaymentHistoryList({ payments }: { payments: PaymentWithClient[] }) {
  const categoryFilter = useCategoryFilter();
  const [service, setService] = useState<string>(ALL_SERVICES);
  const [year, setYear] = useState<string>(YEAR_ALL);
  const [monthIndex, setMonthIndex] = useState<string>(MONTH_ALL);

  // Captured once rather than read directly during render (`new Date()` is
  // impure) — same pattern as ClientMeetingsPanel's own `now`.
  const [now] = useState(() => new Date());

  // Reads categoryFilter.active directly (not the .matches() wrapper) so
  // the dependency array below can name the one Set that actually changes,
  // instead of the whole categoryFilter object (a new reference every
  // render).
  const byCategory = useMemo(
    () =>
      payments.filter(
        (p) => !p.serviceCategory || categoryFilter.active.has(p.serviceCategory)
      ),
    [payments, categoryFilter.active]
  );

  const serviceNames = useMemo(
    () => Array.from(new Set(byCategory.map((p) => p.serviceName))).sort((a, b) => a.localeCompare(b, "cs")),
    [byCategory]
  );

  // Every year a payment actually landed in, plus the current one even
  // before anything has — so "2026" is pickable on day one, not only once
  // a first payment exists to derive it from.
  const years = useMemo(() => {
    const set = new Set(byCategory.map((p) => new Date(p.createdAt).getFullYear()));
    set.add(now.getFullYear());
    return Array.from(set).sort((a, b) => b - a);
  }, [byCategory, now]);

  // Falls back to "all" on its own once a category toggle makes the
  // previously-picked service name disappear from serviceNames, instead of
  // filtering by a selection the dropdown no longer even shows.
  const effectiveService = serviceNames.includes(service) ? service : ALL_SERVICES;

  const visible = useMemo(() => {
    return byCategory.filter((p) => {
      if (effectiveService !== ALL_SERVICES && p.serviceName !== effectiveService) return false;
      if (year === YEAR_ALL) return true;
      const d = new Date(p.createdAt);
      if (d.getFullYear() !== Number(year)) return false;
      if (monthIndex === MONTH_ALL) return true;
      return d.getMonth() === Number(monthIndex);
    });
  }, [byCategory, effectiveService, year, monthIndex]);

  const earnedCents = useMemo(
    () =>
      visible
        .filter((p) => p.status === "succeeded")
        .reduce((sum, p) => sum + p.amountCents, 0),
    [visible]
  );

  return (
    <div className="flex flex-col gap-3">
      <CategoryFilter active={categoryFilter.active} onToggle={categoryFilter.toggle} />

      <div className="flex flex-wrap items-center gap-2">
        <Select
          items={[
            { value: ALL_SERVICES, label: "Všechny služby" },
            ...serviceNames.map((name) => ({ value: name, label: name })),
          ]}
          value={effectiveService}
          onValueChange={(v) => setService(v ?? ALL_SERVICES)}
        >
          <SelectTrigger className="w-full sm:w-56">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL_SERVICES}>Všechny služby</SelectItem>
            {serviceNames.map((name) => (
              <SelectItem key={name} value={name}>
                {name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          items={[
            { value: YEAR_ALL, label: "Celé období" },
            ...years.map((y) => ({ value: String(y), label: String(y) })),
          ]}
          value={year}
          onValueChange={(v) => {
            setYear(v ?? YEAR_ALL);
            setMonthIndex(MONTH_ALL);
          }}
        >
          <SelectTrigger className="w-full sm:w-36">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={YEAR_ALL}>Celé období</SelectItem>
            {years.map((y) => (
              <SelectItem key={y} value={String(y)}>
                {y}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          items={[
            { value: MONTH_ALL, label: "Celý rok" },
            ...MONTH_NAMES.map((name, i) => ({ value: String(i), label: name })),
          ]}
          value={monthIndex}
          onValueChange={(v) => setMonthIndex(v ?? MONTH_ALL)}
          disabled={year === YEAR_ALL}
        >
          <SelectTrigger className="w-full sm:w-36">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={MONTH_ALL}>Celý rok</SelectItem>
            {MONTH_NAMES.map((name, i) => (
              <SelectItem key={name} value={String(i)}>
                {name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {year !== YEAR_ALL && (
        <p className="text-sm text-muted-foreground">
          Vyděláno {monthIndex === MONTH_ALL ? `v roce ${year}` : `za vybraný měsíc`}:{" "}
          <span className="font-medium text-foreground">{formatPrice(earnedCents, "CZK")}</span>
        </p>
      )}

      {visible.length === 0 ? (
        <p className="text-sm text-muted-foreground">Žádná platba neodpovídá filtru.</p>
      ) : (
        <ShowMoreList
          items={visible}
          initialCount={3}
          renderItem={(payment) => (
            // Every row here is already settled — same opacity-60 "this
            // part's done" treatment past termíny get elsewhere
            // (event-row.tsx, BookingOrdersHistory's faded cards above),
            // not conditional on status since this list has no
            // pending/actionable rows at all.
            <Card key={payment.id} elevated className="opacity-60">
              <CardContent className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex flex-col gap-0.5">
                    {payment.clientId ? (
                      <Link
                        href={`/admin/clients/${payment.clientId}`}
                        className="font-medium hover:underline"
                      >
                        {payment.clientName}
                      </Link>
                    ) : (
                      <span className="font-medium">{payment.clientName}</span>
                    )}
                    <span className="text-sm text-muted-foreground">
                      {formatCzechDayMonth(new Date(payment.createdAt))}
                    </span>
                  </div>
                  <Badge variant="outline">{payment.serviceName}</Badge>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-medium tabular-nums">
                    {formatPrice(payment.amountCents, payment.currency)}
                  </span>
                  <Badge variant={paymentStatusBadgeVariant(payment.status)}>
                    {PAYMENT_STATUS_LABEL[payment.status]}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          )}
        />
      )}
    </div>
  );
}
