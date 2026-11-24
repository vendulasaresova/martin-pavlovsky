"use client";

import { Eye } from "lucide-react";

import { Button } from "@/design-system/atoms/button";
import { StatusBadge } from "@/design-system/molecules/status-badge";
import { ConfirmDialog } from "@/design-system/organisms/confirm-dialog";
import { toast } from "@/design-system/organisms/toast";

// In the nutrition and training plan editors: a plan starts as a koncept the
// client can't see; this shows it to them and tells them (notification +
// e-mail), via publishNutritionPlan / publishTrainingPlan. Once published
// there's nothing left to do here, so it renders nothing.
export function PublishPlanButton({
  publishedAt,
  where,
  publish,
}: {
  publishedAt: string | null;
  /** Where the client finds it, e.g. „v záložce Výživa“. */
  where: string;
  publish: () => Promise<{ ok: true } | { ok: false; error: string }>;
}) {
  if (publishedAt) return null;

  return (
    <>
      <StatusBadge status="draft" />
      <ConfirmDialog
        trigger={<Button type="button" size="sm" />}
        title="Zveřejnit plán klientovi?"
        description={`Klient plán uvidí v klientské zóně ${where} a přijde mu upozornění a e-mail s odkazem. Upravovat ho můžeš i potom.`}
        confirmLabel="Zveřejnit"
        cancelLabel="Zpět"
        destructive={false}
        onConfirm={async () => {
          const result = await publish();
          if (result.ok) toast.success("Plán je zveřejněný, klientovi odešel e-mail.");
          else toast.error(result.error);
        }}
      >
        <Eye />
        Zveřejnit klientovi
      </ConfirmDialog>
    </>
  );
}
