"use client";

import { ChevronDown, LogOut } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ROLE_TONES, StatusBadge } from "@/components/shared/status-badge";
import { useLogout } from "@/hooks/use-logout";
import { usePermissions } from "@/hooks/use-permissions";
import { initials } from "@/utils/text";

/** Avatar, name and role of the signed-in user, with the sign-out action. */
export function UserMenu() {
  const { t } = useTranslation();
  const { user } = usePermissions();
  const { logout, isLoggingOut } = useLogout();
  if (!user) return null;

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="h-9 gap-2 px-1.5 sm:px-2" aria-label={t("userMenu.label")}>
          <Avatar className="size-7">
            <AvatarFallback>{initials(user.name)}</AvatarFallback>
          </Avatar>
          <span className="hidden text-left leading-tight md:block">
            <span className="block max-w-40 truncate text-sm font-medium">{user.name}</span>
            <span className="block text-xs font-normal text-muted-foreground">{t(`roles.${user.role}`)}</span>
          </span>
          <ChevronDown className="hidden size-3.5 text-muted-foreground md:block" aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel className="space-y-1 font-normal">
          <span className="block text-xs text-muted-foreground">{t("userMenu.signedInAs")}</span>
          <span className="block truncate text-sm font-medium">{user.name}</span>
          <span className="block truncate text-xs text-muted-foreground">{user.email}</span>
          <span className="flex items-center gap-2 pt-1 text-xs text-muted-foreground">
            {t("userMenu.role")}
            <StatusBadge tone={ROLE_TONES[user.role]}>{t(`roles.${user.role}`)}</StatusBadge>
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem disabled={isLoggingOut} onSelect={() => void logout()}>
          <LogOut aria-hidden="true" />
          {t("actions.logout")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
