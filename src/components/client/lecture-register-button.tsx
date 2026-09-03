"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { registerForLecture } from "@/app/client/actions";
import { Button } from "@/components/ui/button";

export function LectureRegisterButton({ lectureId }: { lectureId: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="flex flex-col items-end gap-1">
      <Button
        type="button"
        size="sm"
        disabled={isPending}
        onClick={() => {
          setError(null);
          startTransition(async () => {
            const result = await registerForLecture(lectureId);
            if (!result.ok) {
              setError(result.error);
              return;
            }
            router.refresh();
          });
        }}
      >
        {isPending ? "Registruji…" : "Zaregistrovat se"}
      </Button>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
