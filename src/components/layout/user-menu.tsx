"use client";

import Link from "next/link";
import { ChevronDown, LogOut, UserRound } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { RoleBadge } from "@/components/shared/status-badge";
import { useLogout } from "@/hooks/use-logout";
import { usePermissions } from "@/hooks/use-permissions";
import { initials } from "@/utils/text";
import { ACCOUNT } from "./nav-config";

/** Avatar, name and role of the signed-in user, their account and the sign-out action. */
export function UserMenu() {
  const { t } = useTranslation();
  const { user } = usePermissions();
  const { logout, isLoggingOut } = useLogout();
  if (!user) return null;

  const roleLabel = t(`roles.${user.role}`);

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger className="flex h-9 items-center gap-2 rounded-md pr-1.5 pl-1 text-left transition-colors duration-150 outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/40 data-[state=open]:bg-accent">
        <Avatar className="size-7" aria-hidden="true">
          <AvatarFallback>{initials(user.name)}</AvatarFallback>
        </Avatar>
        <span className="hidden min-w-0 leading-4 sm:block">
          <span className="block max-w-40 truncate text-13 font-medium">{user.name}</span>{" "}
          <span className="block truncate text-xs text-muted-foreground">{roleLabel}</span>
        </span>
        <span className="sr-only">{t("userMenu.label")}</span>
        <ChevronDown className="hidden size-3.5 text-muted-foreground sm:block" aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <div className="flex items-center gap-2.5 px-2 py-2">
          <Avatar className="size-8" aria-hidden="true">
            <AvatarFallback>{initials(user.name)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="truncate text-13 font-medium">{user.name}</p>
            <p className="truncate text-xs text-muted-foreground">{user.email}</p>
          </div>
        </div>
        <DropdownMenuLabel className="flex items-center justify-between gap-2 pt-0 font-normal">
          {t("userMenu.role")}
          <RoleBadge>{roleLabel}</RoleBadge>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href={ACCOUNT.href}>
            <UserRound aria-hidden="true" />
            {t("userMenu.account")}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem disabled={isLoggingOut} onSelect={() => void logout()}>
          <LogOut aria-hidden="true" />
          {t("actions.logout")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
