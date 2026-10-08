"use client";

import { useState } from "react";
import { Pencil } from "lucide-react";

import { updateClientNotes } from "@/app/admin/clients/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/drawer";
import { Label } from "@/components/ui/label";
import { RichTextEditor } from "@/components/ui/rich-text-editor";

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
    <Card elevated>
      <CardHeader>
        <div className="flex items-center justify-between gap-3">
          <CardTitle>Poznámky</CardTitle>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Upravit poznámku"
            onClick={() => setOpen(true)}
          >
            <Pencil />
          </Button>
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

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Poznámky</DialogTitle>
          </DialogHeader>
          <form
            action={async (formData) => {
              await updateClientNotes(clientId, formData);
              setOpen(false);
            }}
            className="flex flex-col gap-4"
          >
            <div className="flex flex-col gap-1.5">
              <Label>Soukromé poznámky</Label>
              <RichTextEditor
                name="notes"
                defaultValue={notes ?? ""}
                placeholder="Soukromé poznámky o klientovi…"
              />
            </div>
            <DialogFooter>
              <Button type="submit" size="sm">
                Uložit
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
