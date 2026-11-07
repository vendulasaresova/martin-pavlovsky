import Link from "next/link";
import { notFound } from "next/navigation";

import {
  recordLecturePayment,
  unregisterClientFromLecture,
  updateLecture,
} from "@/app/admin/lectures/actions";
import { AddLectureRegistrationDialog } from "@/components/admin/add-lecture-registration-dialog";
import { DeleteIconButton } from "@/components/admin/delete-icon-button";
import { DeleteLectureButton } from "@/components/admin/delete-lecture-button";
import { ErrorBanner } from "@/components/admin/error-banner";
import { LectureFormFields } from "@/components/admin/lecture-form-fields";
import { RecordPaymentDialog } from "@/components/admin/record-payment-dialog";
import { Button } from "@/design-system/atoms/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/design-system/molecules/card";
import { getCurrentProvider } from "@/lib/auth/get-current-provider";
import { listClientsForProvider } from "@/lib/db/queries/clients";
import { formatCzechDayMonth } from "@/lib/date";
import { getLectureById, getRegistrationsForLecture } from "@/lib/db/queries/lectures";
import { LinkButton } from "@/design-system/atoms/link-button";
import { EmptyState } from "@/design-system/molecules/empty-state";

export default async function EditLecturePage({
  params,
}: PageProps<"/admin/lectures/[id]">) {
  const { id } = await params;
  const provider = await getCurrentProvider();

  const lecture = await getLectureById(id, provider.id);
  if (!lecture) notFound();

  const [registrations, clients] = await Promise.all([
    getRegistrationsForLecture(lecture.id),
    listClientsForProvider(provider.id),
  ]);

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      <div>
        <Link
          href="/admin/lectures"
          className="text-sm text-muted-foreground hover:underline"
        >
          ← Přednášky
        </Link>
        <h1 className="text-h1 mt-2">{lecture.title}</h1>
      </div>

      <ErrorBanner />

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
            <CardTitle>
              Přihlášení
              {registrations.length > 0 && ` (${registrations.length})`}
            </CardTitle>
            <div className="flex flex-wrap items-center gap-2">
              {registrations.length > 0 && (
                <LinkButton
                  href={`/admin/lectures/${lecture.id}/export`}
                  size="sm"
                  variant="outline"
                >
                  Export CSV
                </LinkButton>
              )}
              <AddLectureRegistrationDialog lectureId={lecture.id} clients={clients} />
            </div>
          </CardHeader>
          <CardContent>
            {registrations.length === 0 ? (
              <EmptyState>Zatím nikdo přihlášený.</EmptyState>
            ) : (
              <div className="flex flex-col gap-2">
                {registrations.map((registration) => (
                  <div
                    key={registration.registrationId}
                    className="flex items-center justify-between gap-3"
                  >
                    <div className="flex flex-col">
                      <span className="text-sm font-medium">{registration.name}</span>
                      <span className="text-xs text-muted-foreground">
                        {registration.email}
                      </span>
                      {lecture.priceCents !== null && (
                        <span className="text-xs text-muted-foreground">
                          {registration.paidAt
                            ? `Zaplaceno ${formatCzechDayMonth(new Date(registration.paidAt))}`
                            : "Nezaplaceno"}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      {lecture.priceCents !== null && !registration.paidAt && (
                        <RecordPaymentDialog
                          assignmentId={registration.registrationId}
                          defaultAmountKc={lecture.priceCents / 100}
                          action={recordLecturePayment}
                        />
                      )}
                      <DeleteIconButton
                        label={`Odhlásit ${registration.name}`}
                        confirmMessage={`Opravdu odhlásit ${registration.name}?`}
                        onDelete={unregisterClientFromLecture.bind(
                          null,
                          lecture.id,
                          registration.clientId
                        )}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Údaje</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              action={updateLecture.bind(null, lecture.id)}
              className="flex flex-col gap-4"
            >
              <LectureFormFields lecture={lecture} />
              <div className="mt-2 flex items-center justify-between gap-3">
                <DeleteLectureButton lectureId={lecture.id} />
                <Button type="submit" size="sm">Uložit změny</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
