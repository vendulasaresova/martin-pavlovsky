"use client";

import { useFormStatus } from "react-dom";

import { Button } from "@/components/ui/button";

export function SaveButton({
  children = "Uložit",
}: {
  children?: React.ReactNode;
}) {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" size="sm" variant="outline" disabled={pending}>
      {pending ? "Ukládám…" : children}
    </Button>
  );
}
