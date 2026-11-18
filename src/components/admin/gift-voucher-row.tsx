"use client";

import Link from "next/link";
import { Ban, Printer } from "lucide-react";

import { cancelVoucher, confirmVoucherPayment, markVoucherRedeemed } from "@/app/admin/poukazy/actions";
import { ActivateVoucherDialog } from "@/components/admin/gift-voucher-dialogs";
import { Badge } from "@/design-system/atoms/badge";
import { Button } from "@/design-system/atoms/button";
import { IconButton } from "@/design-system/atoms/icon-button";
import { ListItem } from "@/design-system/molecules/list-item";
import { StatusBadge, type Status } from "@/design-system/molecules/status-badge";
import { ConfirmDialog } from "@/design-system/organisms/confirm-dialog";
import type { AdminGiftVoucher } from "@/lib/db/queries/gift-vouchers";
import { formatVoucherDate, formatVoucherSerial, type GiftVoucherStatus } from "@/lib/gift-vouchers";
import { formatPrice } from "@/lib/price";

const BADGE: Record<GiftVoucherStatus, Status> = {
  inactive: "unsold",
  pending_payment: "pending",
  active: "active",
  redeemed: "redeemed",
  cancelled: "cancelled",
  expired: "expired",
};

function isoDate(iso: string) {
  return formatVoucherDate(new Date(iso).toLocaleDateString("en-CA"));
}

function describe(v: AdminGiftVoucher) {
  const buyer = [v.buyerName, v.buyerEmail, v.buyerPhone].filter(Boolean).join(", ");
  switch (v.status) {
    case "inactive":
      return "Vytištěný, čeká na prodej";
    case "pending_payment":
      return `Kupuje na webu: ${buyer || "neznámý"}${v.requestedAt ? ` · ${isoDate(v.requestedAt)}` : ""}${
        v.priceCents != null ? ` · ${formatPrice(v.priceCents)}` : ""
      }`;
    case "active":
      return `Platí do ${v.validUntil ? formatVoucherDate(v.validUntil) : "?"}${buyer ? ` · koupil/a ${buyer}` : ""}`;
    case "redeemed":
      return `Uplatněno${v.redeemedAt ? ` ${isoDate(v.redeemedAt)}` : ""}${
        v.redeemedClientName ? ` · ${v.redeemedClientName}` : ""
      }`;
    case "expired":
      return `Propadlo ${v.validUntil ? formatVoucherDate(v.validUntil) : ""}${buyer ? ` · koupil/a ${buyer}` : ""}`;
    case "cancelled":
      return buyer ? `Zrušeno · ${buyer}` : "Zrušeno";
  }
}

// One voucher in the admin overview: code and number, what it's for, where
// it is in its life, and the one action that moves it on.
export function GiftVoucherRow({
  voucher: v,
  services,
}: {
  voucher: AdminGiftVoucher;
  services: { id: string; name: string; priceCents: number }[];
}) {
  const printable = v.status === "inactive" || v.status === "active";
  const cancellable = v.status === "inactive" || v.status === "pending_payment" || v.status === "active";

  return (
    <ListItem
      muted={v.status === "redeemed" || v.status === "cancelled" || v.status === "expired"}
      href={v.redeemedClientId ? `/admin/clients/${v.redeemedClientId}` : undefined}
      title={
        <span className="flex items-baseline gap-2">
          <span className="font-mono tracking-wide">{v.code}</span>
          <span className="text-sm font-normal text-muted-foreground">{formatVoucherSerial(v.serial)}</span>
        </span>
      }
      meta={v.serviceName ? <Badge variant="outline">{v.serviceName}</Badge> : undefined}
      description={describe(v)}
      trailing={
        <>
          <StatusBadge status={BADGE[v.status]} />
          {v.status === "pending_payment" && (
            <form action={confirmVoucherPayment.bind(null, v.id)}>
              <Button type="submit" size="sm">
                Platba přišla, aktivovat
              </Button>
            </form>
          )}
          {v.status === "inactive" && (
            <ActivateVoucherDialog
              voucherId={v.id}
              code={v.code}
              services={services}
              defaultServiceTypeId={v.serviceTypeId}
            />
          )}
          {printable && (
            <IconButton
              aria-label={`Vytisknout poukaz ${v.code}`}
              render={<Link href={`/tisk/poukazy?ids=${v.id}`} target="_blank" />}
              nativeButton={false}
            >
              <Printer />
            </IconButton>
          )}
          {v.status === "active" && (
            <form action={markVoucherRedeemed.bind(null, v.id)}>
              <Button type="submit" size="sm" variant="outline">
                Uplatněno
              </Button>
            </form>
          )}
          {cancellable && (
            <ConfirmDialog
              trigger={<IconButton aria-label={`Zrušit poukaz ${v.code}`} />}
              title={`Zrušit poukaz ${v.code}?`}
              description="Kód přestane platit. Vrácení peněz, pokud za něj někdo zaplatil, vyřešíš mimo aplikaci."
              confirmLabel="Zrušit poukaz"
              cancelLabel="Ponechat"
              onConfirm={() => cancelVoucher(v.id)}
            >
              <Ban />
            </ConfirmDialog>
          )}
        </>
      }
    />
  );
}
