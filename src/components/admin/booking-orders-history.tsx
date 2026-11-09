"use client";

import { BookingOrderCard } from "@/components/admin/booking-order-card";
import { ShowMoreList } from "@/design-system/molecules/show-more-list";
import type { BookingOrder } from "@/lib/db/queries/payments";

// Just the "hand ShowMoreList a renderItem closure" part pulled out into its
// own Client Component — a Server Component (the Platby page itself) can't
// pass that closure across the RSC boundary directly ("Functions cannot be
// passed directly to Client Components"), so this is the thinnest wrapper
// that lets the Proběhlé section still render through the shared
// ShowMoreList/BookingOrderCard pieces instead of duplicating either.
export function BookingOrdersHistory({ orders }: { orders: BookingOrder[] }) {
  return (
    <ShowMoreList
      history
      items={orders}
      initialCount={5}
      itemList="divided"
      renderItem={(order) => <BookingOrderCard key={order.id} order={order} faded />}
    />
  );
}
