import Image from "next/image";

import { cn } from "@/lib/utils";

export function getInitials(name: string) {
  const parts = name.trim().split(/\s+/);
  const initials = parts.length > 1 ? `${parts[0][0]}${parts.at(-1)![0]}` : parts[0].slice(0, 2);
  return initials.toUpperCase();
}

// Shared avatar treatment for the client zone — the header's own
// AvatarMenu (client/layout.tsx) and the profil page both need the exact
// same circle, just at a bigger size on the profile header, so this lives
// as its own component instead of staying private to layout.tsx.
export function AvatarCircle({
  client,
  size,
}: {
  client: { name: string; avatarUrl: string | null };
  size: "sm" | "lg" | "xl";
}) {
  const sizePx = size === "xl" ? 80 : size === "lg" ? 48 : 40;
  return (
    <div
      className={cn(
        "relative flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary font-semibold text-primary-foreground",
        size === "xl" && "size-20 text-2xl",
        size === "lg" && "size-12 text-sm",
        size === "sm" && "size-10 text-xs"
      )}
    >
      {client.avatarUrl ? (
        <Image
          src={client.avatarUrl}
          alt={client.name}
          fill
          sizes={`${sizePx}px`}
          className="object-cover"
        />
      ) : (
        getInitials(client.name)
      )}
    </div>
  );
}
