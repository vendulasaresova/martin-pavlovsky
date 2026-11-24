import { Check } from "lucide-react";
import type { ReactNode } from "react";

import { IconChip } from "@/design-system/atoms/icon-chip";
import { Card, CardContent, CardHeader, CardTitle } from "@/design-system/molecules/card";
import { FeatureList } from "@/design-system/molecules/feature-list";
import { ListItem } from "@/design-system/molecules/list-item";

// The two pieces of the "plán připravuju" state, shared by Výživa
// (NutritionComingSoon: several steps) and Trénink's Moje plány (just the
// last one), so a client waiting for either plan sees the same thing.

// One step on the way to the plan: a check once done, otherwise its own icon
// and, if the client can do something about it, an action on the right.
export function ComingSoonStep({
  done = false,
  icon,
  title,
  description,
  action,
}: {
  done?: boolean;
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <ListItem
      leading={
        <IconChip tone={done ? "success" : "neutral"}>
          {done ? <Check strokeWidth={2} /> : icon}
        </IconChip>
      }
      title={
        <>
          {title}
          {done && <span className="sr-only"> (hotovo)</span>}
        </>
      }
      description={description}
      trailing={!done && action}
    />
  );
}

// "Co tu pak najdeš": what the finished plan will hold.
export function ComingSoonFeatures({ items }: { items: string[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Co tu pak najdeš</CardTitle>
      </CardHeader>
      <CardContent>
        <FeatureList size="sm" items={items} />
      </CardContent>
    </Card>
  );
}
