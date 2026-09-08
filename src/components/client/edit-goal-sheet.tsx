"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ClipboardList } from "lucide-react";

import { IntakeWizard } from "@/components/client/intake-wizard";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useMediaQuery } from "@/hooks/use-media-query";
import type { MyAnamnesis } from "@/lib/db/queries/anamnesis";

// A permanent, always-available entry point into the same "Něco o mě"
// wizard the notification-center drawer opens — that one only ever shows up
// once (gated on !submittedByClientAt, see client/layout.tsx), so without
// this a client could never revisit or update their own stated goal after
// the first submission. Same Sheet + IntakeWizard wiring as
// notification-center.tsx, just triggered from a plain button instead of a
// notification.
export function EditGoalSheet({ existing }: { existing: MyAnamnesis | null }) {
  const router = useRouter();
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={<Button type="button" variant="outline" className="w-fit" />}
      >
        <ClipboardList />
        Něco o mě
      </SheetTrigger>
      <SheetContent
        side={isDesktop ? "right" : "bottom"}
        className="w-full gap-0 p-0 data-[side=right]:sm:max-w-md"
      >
        <SheetTitle className="sr-only">Něco o mě</SheetTitle>
        <IntakeWizard
          existing={existing}
          onSubmitted={() => {
            setOpen(false);
            router.refresh();
          }}
        />
      </SheetContent>
    </Sheet>
  );
}
