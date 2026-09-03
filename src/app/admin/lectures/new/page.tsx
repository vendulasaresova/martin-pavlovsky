import Link from "next/link";

import { createLecture } from "@/app/admin/lectures/actions";
import { LectureFormFields } from "@/components/admin/lecture-form-fields";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function NewLecturePage({
  searchParams,
}: PageProps<"/admin/lectures/new">) {
  const { error } = await searchParams;

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6">
      <div>
        <Link
          href="/admin/lectures"
          className="text-sm text-muted-foreground hover:underline"
        >
          ← Přednášky
        </Link>
        <h1 className="mt-2 text-2xl font-medium tracking-tight">Nová přednáška</h1>
      </div>

      {typeof error === "string" && (
        <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Údaje</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={createLecture} className="flex flex-col gap-4">
            <LectureFormFields />
            <Button type="submit" className="mt-2">
              Uložit přednášku
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
