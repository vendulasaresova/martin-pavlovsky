"use client";

import type { ReactNode } from "react";
import { Accordion as AccordionPrimitive } from "@base-ui/react/accordion";
import { Plus } from "lucide-react";

import { cn } from "@/lib/utils";

export type FaqItem = {
  q: string;
  a: ReactNode;
};

// The public site's FAQ list. Built on the same flush, hairline-divided
// rhythm as the "Jak to probíhá" steps list (divide-y + border-y, no
// floating cards) so it reads as part of the site rather than a generic
// widget. The "+" marker rotates into an "×" on open and picks up the
// --wine accent — the same accent the numbered steps and check bullets use.
export function Faq({
  items,
  className,
}: {
  items: FaqItem[];
  className?: string;
}) {
  return (
    <AccordionPrimitive.Root
      className={cn(
        "divide-y divide-border/60 border-y border-border/60",
        className
      )}
    >
      {items.map((item, i) => (
        <AccordionPrimitive.Item key={item.q} value={String(i)}>
          <AccordionPrimitive.Header>
            <AccordionPrimitive.Trigger className="group/faq flex w-full cursor-pointer items-start gap-5 rounded-lg py-5 text-left outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset sm:gap-8 sm:py-6">
              <span className="flex-1 text-base font-medium tracking-tight text-balance transition-colors group-hover/faq:text-wine group-data-[panel-open]/faq:text-wine sm:text-lg">
                {item.q}
              </span>
              <span
                aria-hidden
                className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full text-muted-foreground ring-1 ring-foreground/15 transition-[transform,color,box-shadow] duration-300 ease-out group-hover/faq:text-foreground group-data-[panel-open]/faq:rotate-45 group-data-[panel-open]/faq:text-wine group-data-[panel-open]/faq:ring-wine"
              >
                <Plus className="size-4" strokeWidth={2} />
              </span>
            </AccordionPrimitive.Trigger>
          </AccordionPrimitive.Header>
          <AccordionPrimitive.Panel className="h-[var(--accordion-panel-height)] overflow-hidden transition-[height,opacity] duration-300 ease-out data-ending-style:h-0 data-ending-style:opacity-0 data-starting-style:h-0 data-starting-style:opacity-0">
            <p className="max-w-2xl pr-12 pb-6 text-[15px] leading-relaxed text-muted-foreground text-pretty">
              {item.a}
            </p>
          </AccordionPrimitive.Panel>
        </AccordionPrimitive.Item>
      ))}
    </AccordionPrimitive.Root>
  );
}
