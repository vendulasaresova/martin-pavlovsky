"use client";

import { useState } from "react";

import { createGiftVoucherRequest } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { track } from "@/lib/analytics";
import { SERVICE_PRICING } from "@/lib/constants";
import { SERVICES_CONTENT } from "@/lib/services-content";
import { cn } from "@/lib/utils";

const SERVICE_OPTIONS = SERVICES_CONTENT.map((service) => ({
  id: service.id,
  name: service.name,
  price: SERVICE_PRICING[service.id as keyof typeof SERVICE_PRICING]?.price,
}));

const AMOUNT_PRESETS_KC = [500, 1000, 2000, 3000];

// No Stripe account exists yet (see payments.isMock) — this is a request,
// not a checkout: Martin sees it in /admin/poukazky, arranges payment by
// hand and sends the voucher himself. Same shape as BookingWidget
// (components/booking/booking-widget.tsx): local status machine around one
// server action, no page reload.
export function GiftVoucherForm() {
  const [optionType, setOptionType] = useState<"amount" | "service">("amount");
  const [serviceId, setServiceId] = useState(SERVICE_OPTIONS[0]?.id ?? "vyziva");
  const [amountKc, setAmountKc] = useState(1000);
  const [customAmount, setCustomAmount] = useState(false);
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");

  async function handleSubmit(formData: FormData) {
    setStatus("submitting");

    const base = {
      buyerName: String(formData.get("buyerName") ?? ""),
      buyerEmail: String(formData.get("buyerEmail") ?? ""),
      buyerPhone: String(formData.get("buyerPhone") ?? ""),
      recipientName: String(formData.get("recipientName") ?? ""),
      note: String(formData.get("note") ?? ""),
    };

    const result = await createGiftVoucherRequest(
      optionType === "service"
        ? { ...base, optionType: "service", serviceId }
        : { ...base, optionType: "amount", amountKc }
    );

    if (result.ok) {
      track("voucher_request_submit", { option_type: optionType });
      setStatus("success");
    } else {
      track("voucher_request_error", { option_type: optionType });
      setStatus("error");
      setErrorMessage(result.error);
    }
  }

  if (status === "success") {
    return (
      <div className="flex flex-col items-center gap-2 rounded-3xl bg-background p-8 text-center text-foreground">
        <p className="text-lg font-medium">Díky, žádost mám.</p>
        <p className="text-sm text-muted-foreground">
          Ozvu se ti do 24 hodin v pracovní dny a domluvíme platbu a předání
          poukazu.
        </p>
      </div>
    );
  }

  return (
    <form
      action={handleSubmit}
      data-clarity-mask="true"
      className="flex flex-col gap-5 rounded-3xl bg-background p-6 text-left text-foreground sm:p-8"
    >
      <div className="flex flex-col gap-2">
        <Label>Poukaz na</Label>
        <RadioGroup
          value={optionType}
          onValueChange={(value) => setOptionType(value as "amount" | "service")}
        >
          <Label className="font-normal">
            <RadioGroupItem value="amount" />
            Částku, kterou si vybere sám
          </Label>
          <Label className="font-normal">
            <RadioGroupItem value="service" />
            Konkrétní službu
          </Label>
        </RadioGroup>
      </div>

      {optionType === "amount" ? (
        <div className="flex flex-col gap-2">
          <Label>Částka</Label>
          <div className="flex flex-wrap gap-2">
            {AMOUNT_PRESETS_KC.map((kc) => (
              <button
                key={kc}
                type="button"
                onClick={() => {
                  setAmountKc(kc);
                  setCustomAmount(false);
                }}
                className={cn(
                  "cursor-pointer rounded-full border px-4 py-1.5 text-sm transition-colors",
                  !customAmount && amountKc === kc
                    ? "border-transparent bg-primary text-primary-foreground"
                    : "border-border hover:bg-muted"
                )}
              >
                {kc.toLocaleString("cs-CZ")} Kč
              </button>
            ))}
            <button
              type="button"
              onClick={() => setCustomAmount(true)}
              className={cn(
                "cursor-pointer rounded-full border px-4 py-1.5 text-sm transition-colors",
                customAmount
                  ? "border-transparent bg-primary text-primary-foreground"
                  : "border-border hover:bg-muted"
              )}
            >
              Jiná částka
            </button>
          </div>
          {customAmount && (
            <Input
              type="number"
              min={100}
              step={100}
              value={amountKc}
              onChange={(e) => setAmountKc(Number(e.target.value))}
              aria-label="Vlastní částka v Kč"
              className="w-32"
            />
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          <Label>Služba</Label>
          <RadioGroup value={serviceId} onValueChange={setServiceId}>
            {SERVICE_OPTIONS.map((service) => (
              <Label key={service.id} className="justify-between font-normal">
                <span className="flex items-center gap-2">
                  <RadioGroupItem value={service.id} />
                  {service.name}
                </span>
                {service.price && (
                  <span className="text-sm text-muted-foreground">
                    od {service.price}
                  </span>
                )}
              </Label>
            ))}
          </RadioGroup>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="voucher-buyer-name">Tvoje jméno</Label>
          <Input id="voucher-buyer-name" name="buyerName" required />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="voucher-buyer-email">E-mail</Label>
          <Input id="voucher-buyer-email" name="buyerEmail" type="email" required />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="voucher-buyer-phone">Telefon (nepovinné)</Label>
          <Input id="voucher-buyer-phone" name="buyerPhone" type="tel" />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="voucher-recipient-name">Pro koho je poukaz (nepovinné)</Label>
          <Input id="voucher-recipient-name" name="recipientName" />
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="voucher-note">Poznámka (nepovinné)</Label>
        <Textarea
          id="voucher-note"
          name="note"
          placeholder="Třeba do kdy ho potřebuješ…"
          className="resize-none"
        />
      </div>

      {status === "error" && (
        <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {errorMessage}
        </p>
      )}

      <Button type="submit" disabled={status === "submitting"} className="h-10 px-6">
        {status === "submitting" ? "Odesílám…" : "Chci dárkový poukaz"}
      </Button>
    </form>
  );
}
