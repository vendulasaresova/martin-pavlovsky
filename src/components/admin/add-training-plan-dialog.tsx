"use client";

import { useState } from "react";

import { createTrainingPlan } from "@/app/admin/clients/actions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function AddTrainingPlanDialog({
  assignmentId,
}: {
  assignmentId: string;
}) {
  const [open, setOpen] = useState(false);
  const action = createTrainingPlan.bind(null, assignmentId);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button size="sm" variant="outline" />}>
        + Nový tréninkový plán
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nový tréninkový plán</DialogTitle>
        </DialogHeader>
        {/* createTrainingPlan redirects straight to the plan editor on
            success, which unmounts this dialog — no manual close needed. */}
        <form action={action} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="title">Název</Label>
            <Input
              id="title"
              name="title"
              placeholder="např. Plán pro posilovnu"
              required
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="notes">Popis</Label>
            <Textarea
              id="notes"
              name="notes"
              placeholder="Krátký popis, který uvidí klient na kartě plánu…"
            />
          </div>
          <DialogFooter>
            <Button type="submit">Vytvořit a upravit</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
