import { useEffect, useState } from "react"
import QRCode from "qrcode"
import type { Meta, StoryObj } from "@storybook/nextjs-vite"

import { PaymentQr } from "@/design-system/organisms/payment-qr"

const meta = {
  title: "Organismy/PaymentQr",
  component: PaymentQr,
  tags: ["!autodocs"],
} satisfies Meta

export default meta
type Story = StoryObj

function useDemoQr() {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    QRCode.toDataURL("SPD*1.0*ACC:CZ6503000000000263794877*AM:890.00*CC:CZK*MSG:Ukazka", { margin: 1, width: 480 }).then(setUrl)
  }, [])
  return url
}

/** Platební krok v panelu: částka, QR, účet pro ruční převod a co bude dál. */
export const VPanelu: Story = {
  render: function Render() {
    const qr = useDemoQr()
    return qr ? (
      <div className="max-w-md">
        <PaymentQr
          qrDataUrl={qr}
          amount="890 Kč"
          account="263794877/0300"
          note="Jakmile platbu uvidíme, potvrdíme ji a uvidíš to tady i v historii plateb."
        />
      </div>
    ) : <span />
  },
}

/** Jen záloha a zbytek hotově: popisek „Záloha“ a dvě věty v poznámce. */
export const Zaloha: Story = {
  render: function Render() {
    const qr = useDemoQr()
    return qr ? (
      <div className="max-w-md">
        <PaymentQr
          qrDataUrl={qr}
          amount="200 Kč"
          amountLabel="Záloha"
          account="263794877/0300"
          note={
            <>
              <p>Zbytek 500 Kč doplatíš hotově na místě.</p>
              <p>Termín ti držíme 24 hodin. Jakmile platbu uvidíme, potvrdíme ji.</p>
            </>
          }
        />
      </div>
    ) : <span />
  },
}

/** Malá varianta uvnitř karty (rezervace z přehledu klientské zóny). */
export const VKarte: Story = {
  render: function Render() {
    const qr = useDemoQr()
    return qr ? (
      <div className="max-w-sm">
        <PaymentQr qrDataUrl={qr} amount="700 Kč" account="263794877/0300" note="Termín ti držíme 24 hodin." size="sm" />
      </div>
    ) : <span />
  },
}
