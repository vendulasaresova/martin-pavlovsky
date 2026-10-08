import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { CreditCard, LogOut, Ruler, User } from "lucide-react";

import { logout } from "@/app/login/actions";
import { BottomNav } from "@/components/client/bottom-nav";
import { DesktopNav } from "@/components/client/desktop-nav";
import { NotificationCenter } from "@/components/client/notification-center";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { getCurrentClient } from "@/lib/auth/get-current-client";
import { getMyAnamnesis } from "@/lib/db/queries/anamnesis";
import { getMyNotifications } from "@/lib/db/queries/notifications";
import { getClientNutritionPlanAssignmentId } from "@/lib/db/queries/nutrition";
import { getClientTrainingPlanAssignmentId } from "@/lib/db/queries/training";
import { cn } from "@/lib/utils";
// Private / internal, never in search results.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/);
  const initials = parts.length > 1 ? `${parts[0][0]}${parts.at(-1)![0]}` : parts[0].slice(0, 2);
  return initials.toUpperCase();
}

function AvatarCircle({
  client,
  size,
}: {
  client: { name: string; avatarUrl: string | null };
  size: "sm" | "lg";
}) {
  return (
    <div
      className={cn(
        "relative flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary font-semibold text-primary-foreground",
        size === "lg" ? "size-12 text-sm" : "size-10 text-xs"
      )}
    >
      {client.avatarUrl ? (
        <Image
          src={client.avatarUrl}
          alt={client.name}
          fill
          sizes={size === "lg" ? "48px" : "40px"}
          className="object-cover"
        />
      ) : (
        getInitials(client.name)
      )}
    </div>
  );
}

const MENU_ITEMS = [
  { href: "/client/profil", label: "Profil", icon: User },
  { href: "/client/mereni", label: "Měření", icon: Ruler },
  { href: "/client/platby", label: "Platby", icon: CreditCard },
];

function AvatarMenu({
  client,
}: {
  client: { name: string; email: string; avatarUrl: string | null };
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <button
            type="button"
            className="cursor-pointer rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          />
        }
      >
        <AvatarCircle client={client} size="lg" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-64 rounded-2xl p-2 shadow-lg">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="flex items-center gap-3 px-1.5 pt-1 pb-3">
            <AvatarCircle client={client} size="sm" />
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="truncate text-sm font-medium text-foreground">
                {client.name}
              </span>
              <span className="truncate text-xs font-normal text-muted-foreground">
                {client.email}
              </span>
            </div>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuGroup className="flex flex-col gap-0.5">
          {MENU_ITEMS.map(({ href, label, icon: Icon }) => (
            <DropdownMenuItem
              key={href}
              className="gap-2.5 rounded-xl px-1.5 py-2"
              render={<Link href={href} />}
            >
              <Icon className="size-4 text-muted-foreground" />
              {label}
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
        <form action={logout} className="mt-1.5">
          <DropdownMenuItem
            variant="destructive"
            nativeButton
            className="gap-2.5 rounded-xl px-1.5 py-2"
            render={<button type="submit" className="w-full" />}
          >
            <LogOut className="size-4" />
            Odhlásit se
          </DropdownMenuItem>
        </form>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default async function ClientLayout({ children }: LayoutProps<"/client">) {
  const client = await getCurrentClient();
  const [nutritionPlanAssignmentId, trainingPlanAssignmentId, myAnamnesis, notifications] =
    await Promise.all([
      getClientNutritionPlanAssignmentId(),
      getClientTrainingPlanAssignmentId(),
      getMyAnamnesis(client.id),
      getMyNotifications(),
    ]);

  return (
    <div className="client-theme flex min-h-svh flex-col bg-background">
      <header className="sticky top-0 z-40 bg-background/90 px-4 py-4 backdrop-blur-sm supports-backdrop-filter:bg-background/70 sm:px-6">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <AvatarMenu client={client} />
            <div className="flex flex-col leading-tight">
              <span className="text-xs text-muted-foreground">Vítej zpět</span>
              <span className="text-sm font-semibold text-foreground">{client.name}</span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <DesktopNav
              nutritionPlanAssignmentId={nutritionPlanAssignmentId}
              trainingPlanAssignmentId={trainingPlanAssignmentId}
            />
            <NotificationCenter
              needsIntake={!myAnamnesis?.submittedByClientAt}
              existing={myAnamnesis}
              notifications={notifications}
            />
          </div>
        </div>
      </header>
      <main className="flex flex-1 flex-col px-4 pb-20 sm:px-6 md:pb-0">{children}</main>
      <BottomNav
        nutritionPlanAssignmentId={nutritionPlanAssignmentId}
        trainingPlanAssignmentId={trainingPlanAssignmentId}
      />
    </div>
  );
}
