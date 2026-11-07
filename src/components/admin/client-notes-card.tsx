"use client";

import { useState } from "react";
import { Pencil } from "lucide-react";

import { updateClientNotes } from "@/app/admin/clients/actions";
import { Button } from "@/design-system/atoms/button";
import { IconButton } from "@/design-system/atoms/icon-button";
import { Card, CardContent, CardHeader, CardTitle } from "@/design-system/molecules/card";
import { Sheet, SheetBody, SheetContent, SheetFooter, SheetForm, SheetHeader, SheetTitle } from "@/design-system/organisms/sheet";
import { RichTextEditor } from "@/design-system/organisms/rich-text-editor";
import { Field } from "@/design-system/molecules/field";

function stripHtml(html: string) {
  return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

export function ClientNotesCard({
  clientId,
  notes,
}: {
  clientId: string;
  notes: string | null;
}) {
  const [open, setOpen] = useState(false);
  const hasText = notes ? stripHtml(notes).length > 0 : false;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-3">
          <CardTitle>Poznámky</CardTitle>
          <IconButton
            type="button"
            variant="ghost"
            size="sm"
            aria-label="Upravit poznámku"
            onClick={() => setOpen(true)}
          >
            <Pencil />
          </IconButton>
        </div>
      </CardHeader>
      <CardContent>
        {hasText ? (
          // Authored by the provider via the same RichTextEditor used for
          // their own private notes — trusted content, not client input.
          <div
            className="text-sm text-foreground [&_ol]:list-decimal [&_ol]:pl-5 [&_p+p]:mt-2 [&_ul]:list-disc [&_ul]:pl-5"
            dangerouslySetInnerHTML={{ __html: notes ?? "" }}
          />
        ) : (
          <p className="text-sm text-muted-foreground">Bez poznámky</p>
        )}
      </CardContent>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>Poznámky</SheetTitle>
          </SheetHeader>
          <SheetForm
            action={async (formData) => {
              await updateClientNotes(clientId, formData);
              setOpen(false);
            }}
          >
            <SheetBody className="flex flex-col gap-4">
              <Field label="Soukromé poznámky">
              <RichTextEditor
                name="notes"
                defaultValue={notes ?? ""}
                placeholder="Soukromé poznámky o klientovi…"
              />
            </Field>
            </SheetBody>
            <SheetFooter>
              <Button type="submit" size="sm">
                Uložit
              </Button>
            </SheetFooter>
          </SheetForm>
        </SheetContent>
      </Sheet>
    </Card>
  );
}
