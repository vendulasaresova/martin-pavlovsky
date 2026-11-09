"use client";

import type { ReactNode } from "react";

import {
  Accordion,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from "@/design-system/molecules/accordion";

export type FaqItem = {
  q: string;
  a: ReactNode;
};

// The public site's FAQ list: the design system's web accordion (hairline-
// divided rows, a plus that turns into a cross), same as the list of services.
export function Faq({
  items,
  className,
}: {
  items: FaqItem[];
  className?: string;
}) {
  return (
    <Accordion variant="web" className={className}>
      {items.map((item, i) => (
        <AccordionItem key={item.q} value={String(i)}>
          <AccordionTrigger>{item.q}</AccordionTrigger>
          <AccordionPanel>
            <p className="max-w-2xl pr-12 leading-relaxed text-muted-foreground text-pretty">
              {item.a}
            </p>
          </AccordionPanel>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
