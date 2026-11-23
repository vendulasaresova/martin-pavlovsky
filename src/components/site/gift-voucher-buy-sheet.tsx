"use client";

import { useState, useTransition } from "react";

import { buyGiftVoucher } from "@/app/(marketing)/poukaz/actions";
import { Button } from "@/design-system/atoms/button";
import { Eyebrow } from "@/design-system/atoms/eyebrow";
import { Input } from "@/design-system/atoms/input";
import { Price } from "@/design-system/atoms/price";
import { Textarea } from "@/design-system/atoms/textarea";
import { Alert } from "@/design-system/molecules/alert";
import { Field } from "@/design-system/molecules/field";
import { PriceSummary } from "@/design-system/molecules/price-summary";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/design-system/molecules/select";
import { PaymentQr } from "@/design-system/organisms/payment-qr";
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetFooter,
  SheetForm,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/design-system/organisms/sheet";
import { TRAINER_ACCOUNT_DISPLAY } from "@/lib/payment-qr";
import { GIFT_VOUCHER_VALID_MONTHS } from "@/lib/gift-vouchers";
import { formatPrice } from "@/lib/price";

// description: shown under the choice once picked (the /poukaz tiles).
type Service = { id: string; name: string; priceCents: number; description?: string };

// Buying a voucher on the web. `code`: a printed voucher someone scanned
// (it gets that code); without it a new voucher is made. Ends on the
// payment QR: the voucher starts to count once Martin sees the transfer.
export function GiftVoucherBuySheet({
  services,
  code = null,
  trigger,
  triggerVariant = "default",
  defaultServiceId = null,
  title = "Koupit poukaz",
}: {
  services: Service[];
  code?: string | null;
  trigger: React.ReactNode;
  triggerVariant?: "default" | "outline";
  // Preselected when the sheet opens (the tile it was opened from).
  defaultServiceId?: string | null;
  title?: string;
}) {
  const [open, setOpen] = useState(false);
  const [serviceId, setServiceId] = useState<string | null>(defaultServiceId);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ code: string; amountCents: number; qrDataUrl: string } | null>(null);
  const service = services.find((s) => s.id === serviceId) ?? null;

  function handleOpenChange(next: boolean) {
    if (!next) {
      setResult(null);
      setError(null);
      setServiceId(defaultServiceId);
    }
    setOpen(next);
  }

  function handleSubmit(formData: FormData) {
    if (!service) return;
    setError(null);
    startTransition(async () => {
      const res = await buyGiftVoucher({
        code,
        serviceTypeId: service.id,
        name: String(formData.get("name") ?? ""),
        email: String(formData.get("email") ?? ""),
        phone: String(formData.get("phone") ?? ""),
        dedication: String(formData.get("dedication") ?? ""),
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setResult({ code: res.code, amountCents: res.amountCents, qrDataUrl: res.qrDataUrl });
    });
  }

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetTrigger render={<Button type="button" size="xl" variant={triggerVariant} />}>{trigger}</SheetTrigger>
      <SheetContent>
        {result ? (
          <>
            <SheetTitle className="sr-only">Poukaz objednán</SheetTitle>
            <div className="flex min-h-0 flex-1 flex-col">
              <SheetHeader>
                <Eyebrow>Poukaz {result.code}</Eyebrow>
                <h1 className="text-h2 text-foreground">Zaplať a poukaz je tvůj</h1>
              </SheetHeader>
              <SheetBody>
                <div className="flex flex-col items-center gap-6">
                  <PaymentQr
                    qrDataUrl={result.qrDataUrl}
                    amount={formatPrice(result.amountCents)}
                    account={TRAINER_ACCOUNT_DISPLAY}
                    note="Jakmile platbu uvidím, poukaz aktivuji."
                  />
                  <p className="text-center text-sm text-muted-foreground">
                    {code
                      ? "Poukaz, který držíš v ruce, pak začne platit. Odstřihni proužek s návodem a poukaz daruj. Obdarovaný naskenuje QR kód a uvidí, co dostal."
                      : `Po aktivaci si ho vytiskneš nebo uložíš jako PDF na martinpavlovsky.cz/poukaz/${result.code}.`}{" "}
                    Platí {GIFT_VOUCHER_VALID_MONTHS} měsíců od zaplacení.
                  </p>
                </div>
              </SheetBody>
              <SheetFooter>
                <Button type="button" size="xl" onClick={() => handleOpenChange(false)}>
                  Hotovo
                </Button>
              </SheetFooter>
            </div>
          </>
        ) : (
          <>
            <SheetTitle className="sr-only">Koupit dárkový poukaz</SheetTitle>
            <div className="flex min-h-0 flex-1 flex-col">
              <SheetHeader>
                <Eyebrow>{code ? `Poukaz ${code}` : "Dárkový poukaz"}</Eyebrow>
                <h1 className="text-h2 text-foreground">{title}</h1>
              </SheetHeader>
              <SheetForm action={handleSubmit} data-clarity-mask="true">
                <SheetBody className="flex flex-col gap-6">
                  {services.length > 1 && (
                  <Field label="Na co poukaz bude" htmlFor="voucher-service">
                    <Select
                      items={services.map((s) => ({ value: s.id, label: s.name }))}
                      value={serviceId}
                      onValueChange={(v) => setServiceId(v)}
                    >
                      <SelectTrigger id="voucher-service" className="w-full">
                        <SelectValue placeholder="Vyber službu" />
                      </SelectTrigger>
                      <SelectContent>
                        {services.map((s) => (
                          <SelectItem key={s.id} value={s.id}>
                            <span className="flex w-full items-baseline justify-between gap-4">
                              <span>{s.name}</span>
                              <Price className="text-muted-foreground">{formatPrice(s.priceCents)}</Price>
                            </span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                  )}
                  {service?.description && (
                    <p className="-mt-3 text-sm text-muted-foreground">{service.description}</p>
                  )}

                  <div className="flex flex-col gap-3">
                    <Field label="Tvoje jméno" htmlFor="voucher-name">
                      <Input id="voucher-name" name="name" autoComplete="name" required />
                    </Field>
                    <Field label="E-mail" htmlFor="voucher-email">
                      <Input id="voucher-email" name="email" type="email" autoComplete="email" required />
                    </Field>
                    <Field label="Telefon (nepovinné)" htmlFor="voucher-phone">
                      <Input id="voucher-phone" name="phone" type="tel" autoComplete="tel" />
                    </Field>
                    {!code && (
                      <Field label="Věnování na poukaz (nepovinné)" htmlFor="voucher-dedication">
                        <Textarea id="voucher-dedication" name="dedication" rows={2} placeholder="Pro Janu k narozeninám" />
                      </Field>
                    )}
                  </div>

                  <div className="flex flex-col gap-3">
                    {service && <PriceSummary price={formatPrice(service.priceCents)} caption="Celkem k zaplacení" />}
                    {error && <Alert>{error}</Alert>}
                  </div>
                </SheetBody>
                <SheetFooter>
                  <Button type="submit" size="xl" disabled={isPending || !service}>
                    {isPending ? "Odesílám…" : service ? "Koupit poukaz" : "Nejdřív vyber službu"}
                  </Button>
                </SheetFooter>
              </SheetForm>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
