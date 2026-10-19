import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { ClientPaymentsSection } from "@/components/client/payments-section";
import { getCurrentClient } from "@/lib/auth/get-current-client";

export default async function ClientPlatbyPage() {
  const client = await getCurrentClient();

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-10 py-6 sm:py-10">
      <div className="flex flex-col gap-4">
        <Link
          href="/client"
          className="flex w-fit items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Přehled
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Platby
        </h1>
      </div>

      <ClientPaymentsSection clientId={client.id} />
    </div>
  );
}
