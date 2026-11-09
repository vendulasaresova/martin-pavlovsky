import type * as React from "react"
import Image from "next/image"

import { Price } from "@/design-system/atoms/price"
import { DescriptionList } from "@/design-system/molecules/description-list"
import { cn } from "@/lib/utils"

type PaymentQrProps = {
  /** SPAYD QR as a data URL (lib/payment-qr.ts). */
  qrDataUrl: string
  /** Formatted amount, e.g. „890 Kč“. Leave out only where the caller doesn't know it. */
  amount?: string
  /** The account for a manual transfer, e.g. „263794877/0300“. */
  account: string
  /** Row label above the QR: „Částka“, or „Záloha“ when only a deposit is due. */
  amountLabel?: string
  /** What happens after paying, e.g. „Termín ti držíme 24 hodin.“ One or more short lines. */
  note?: React.ReactNode
  /** `lg`: the full payment step in a Sheet. `sm`: a compact box inside a card. */
  size?: "lg" | "sm"
  className?: string
}

/**
 * Pay by bank QR: the amount, the QR code, the account for a manual transfer and a note on what
 * happens next. One block for every place that asks for a payment (booking, order, lecture,
 * the client zone's Platby), so the step looks and reads the same everywhere.
 */
function PaymentQr({
  qrDataUrl,
  amount,
  account,
  amountLabel = "Částka",
  note,
  size = "lg",
  className,
}: PaymentQrProps) {
  if (size === "sm") {
    return (
      <div
        data-slot="payment-qr"
        className={cn("flex flex-col items-start gap-2 rounded-box bg-chip p-3", className)}
      >
        <div className="overflow-hidden rounded-control ring-1 ring-foreground/10">
          <Image src={qrDataUrl} alt="QR platba" width={140} height={140} unoptimized />
        </div>
        <p className="text-xs text-chip-foreground">
          Zaplať{amount && <> <Price>{amount}</Price></>} přes QR nebo na účet{" "}
          <span className="font-medium">{account}</span>. {note}
        </p>
      </div>
    )
  }

  return (
    <div data-slot="payment-qr" className={cn("flex flex-col items-center gap-6", className)}>
      {amount && (
        <DescriptionList
          layout="inline"
          className="w-full border-b pb-4"
          items={[{ label: amountLabel, value: <Price size="md">{amount}</Price> }]}
        />
      )}

      <div className="overflow-hidden rounded-card ring-1 ring-foreground/10">
        <Image src={qrDataUrl} alt="QR platba" width={240} height={240} unoptimized />
      </div>

      <div className="flex flex-col items-center gap-0.5 text-center text-sm text-muted-foreground">
        <span>Naskenuj QR kód bankovní aplikací.</span>
        <span>
          Nebo pošli ručně na účet <span className="font-medium text-foreground">{account}</span>.
        </span>
      </div>

      {note && (
        <div className="flex flex-col gap-1.5 rounded-control bg-muted px-3 py-2 text-center text-xs text-muted-foreground">
          {note}
        </div>
      )}
    </div>
  )
}

export { PaymentQr }
export type { PaymentQrProps }
