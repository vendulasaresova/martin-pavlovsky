
import { createLecture } from "@/app/admin/lectures/actions";
import { ErrorBanner } from "@/components/admin/error-banner";
import { LectureFormFields } from "@/components/admin/lecture-form-fields";
import { Button } from "@/design-system/atoms/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/design-system/molecules/card";
import { PageHeader } from "@/design-system/layout/page-header";
import { PageContainer } from "@/design-system/layout/page-container";

export default function NewLecturePage() {
  return (
    <PageContainer size="narrow">
      <PageHeader back={{ href: "/admin/lectures", label: "Přednášky" }} title="Nová přednáška" />

      <ErrorBanner />

      <Card>
        <CardHeader>
          <CardTitle>Údaje</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={createLecture} className="flex flex-col gap-4">
            <LectureFormFields />
            <Button type="submit" size="sm" className="mt-2">
              Uložit přednášku
            </Button>
          </form>
        </CardContent>
      </Card>
    </PageContainer>
  );
}
