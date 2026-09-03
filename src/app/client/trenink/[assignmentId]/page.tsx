import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { TrainingWeekStrip } from "@/components/client/training-week-strip";
import { Badge } from "@/components/ui/badge";
import { Tile } from "@/components/ui/tile";
import { getCurrentClient } from "@/lib/auth/get-current-client";
import { getClientTrainingScheduleForWeek, getTrainingPlansForAssignment } from "@/lib/db/queries/training";
import { getWeekRange } from "@/lib/date";

export default async function ClientTrainingPlansPage({
  params,
  searchParams,
}: PageProps<"/client/trenink/[assignmentId]">) {
  const client = await getCurrentClient();
  const { assignmentId } = await params;
  const { week } = await searchParams;

  const plans = await getTrainingPlansForAssignment(assignmentId);
  if (plans.length === 0) notFound();

  const { monday, days } = getWeekRange(typeof week === "string" ? week : undefined);
  const schedule = await getClientTrainingScheduleForWeek(client.id, days);

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 py-8">
      <Link
        href="/client"
        className="flex w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Přehled
      </Link>

      <div className="flex flex-col gap-3">
        <h1 className="text-3xl font-medium tracking-tight">Tréninkové plány</h1>
        <TrainingWeekStrip
          basePath={`/client/trenink/${assignmentId}`}
          monday={monday}
          days={days}
          entries={schedule}
        />
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        {plans.map((plan) => (
          <Tile
            key={plan.id}
            title={plan.title}
            href={`/client/trenink/${assignmentId}/${plan.id}`}
          >
            <div className="flex flex-col gap-2">
              {plan.focus && (
                <Badge variant="outline" className="w-fit">
                  {plan.focus}
                </Badge>
              )}
              {plan.notes && (
                <p className="line-clamp-3 text-sm text-muted-foreground">{plan.notes}</p>
              )}
            </div>
          </Tile>
        ))}
      </div>
    </div>
  );
}
