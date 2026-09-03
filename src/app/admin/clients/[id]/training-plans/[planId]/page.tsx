import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import {
  deleteTrainingPlan,
  updateTrainingPlanFocus,
  updateTrainingPlanTitle,
} from "@/app/admin/clients/[id]/training-plans/[planId]/actions";
import { AutoSubmitTextField } from "@/components/admin/auto-submit-text-field";
import {
  DeleteIconButton,
  TrainingPlanDaysEditor,
} from "@/components/admin/training-plan-days-editor";
import { getCurrentProvider } from "@/lib/auth/get-current-provider";
import { getTrainingPlanDetail } from "@/lib/db/queries/training";

export default async function TrainingPlanEditorPage({
  params,
}: PageProps<"/admin/clients/[id]/training-plans/[planId]">) {
  await getCurrentProvider();
  const { id, planId } = await params;

  const plan = await getTrainingPlanDetail(planId);
  if (!plan) notFound();

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <Link
        href={`/admin/clients/${id}`}
        className="flex w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Zpět na klienta
      </Link>

      <div className="flex items-center gap-2">
        <form
          action={updateTrainingPlanTitle.bind(null, planId)}
          className="flex-1"
        >
          <AutoSubmitTextField
            name="title"
            defaultValue={plan.title}
            className="text-2xl font-medium tracking-tight"
          />
        </form>
        <DeleteIconButton
          label="Smazat plán"
          confirmMessage="Smazat celý tento tréninkový plán, včetně dnů, cviků a sad?"
          onDelete={deleteTrainingPlan.bind(null, planId)}
        />
      </div>

      <form action={updateTrainingPlanFocus.bind(null, planId)} className="max-w-xs">
        <AutoSubmitTextField
          name="focus"
          defaultValue={plan.focus ?? ""}
          placeholder="Zaměření (např. Nohy) — pro týdenní rozvrh"
          className="text-sm"
        />
      </form>

      <TrainingPlanDaysEditor planId={planId} days={plan.days} />
    </div>
  );
}
