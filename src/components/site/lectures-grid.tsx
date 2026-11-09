"use client";

import { useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";

import { Section } from "@/design-system/layout/section";
import { Button } from "@/design-system/atoms/button";
import { cn } from "@/lib/utils";

const VISIBLE_COUNT = 3;

// Just the interactive shell around the lecture cards — takes them
// pre-rendered as `cards` instead of raw lecture data, so this client
// component never has to import the DB query module NextLecture/LectureCard
// use (that module pulls in next/headers via lib/supabase/server, which
// can't be bundled for the browser). Only the VISIBLE_COUNT soonest show by
// default; the ghost toggle in the header (same top-right spot the
// homepage's services section uses) reveals the rest in place — there's no
// dedicated "/prednasky" page on the public site to link out to instead.
export function LecturesGrid({ cards }: { cards: ReactNode[] }) {
  const [expanded, setExpanded] = useState(false);

  const hasMore = cards.length > VISIBLE_COUNT;
  const visible = expanded ? cards : cards.slice(0, VISIBLE_COUNT);

  return (
    <Section
      id="prednasky"
      eyebrow="Přednášky a workshopy"
      title="Nejbližší termíny."
      description="Kapacita bývá omezená. Zarezervuj si místo včas."
      action={
        hasMore && (
          <Button
            variant="ghost"
            className="h-10 gap-2 rounded-full px-6 text-sm"
            onClick={() => setExpanded((v) => !v)}
          >
            {expanded ? "Zobrazit méně" : "Zobrazit další"}
            <ChevronDown
              className={cn(
                "size-4 transition-transform duration-200",
                expanded && "rotate-180"
              )}
            />
          </Button>
        )
      }
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{visible}</div>
    </Section>
  );
}
