"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useArePhotosInPreparation } from "@/hooks/use-image-files";

export type LeaveGuardProps = {
  isDirty: boolean;
  /** Saves the form; false when it could not be saved (the person stays on the page). */
  onSave: () => Promise<boolean>;
  /** "Quitter sans enregistrer": puts the form back as it was. Its page stays mounted, with what was typed. */
  onDiscard?: () => void;
  /** "Enregistrer et quitter" by default. */
  saveLabel?: string;
};

/** The part of the Navigation API used here, that TypeScript does not know yet. */
type NavigateEvent = Event & { navigationType: string; destination: { url: string; key: string } };
type NavigationApi = EventTarget & { traverseTo: (key: string) => void };
const navigationApi = () => (window as Window & { navigation?: NavigationApi }).navigation;

const isThisPage = (url: URL | HTMLAnchorElement) => url.pathname === window.location.pathname;

/** The link that this click follows in this tab, when it leads to another page of the dashboard. */
function followedLink(event: MouseEvent) {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return null;
  const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
  if (!link || link.isContentEditable || link.hasAttribute("download") || (link.target && link.target !== "_self")) return null;
  if (link.origin !== window.location.origin) return null;
  return isThisPage(link) ? null : link;
}

/** The menu that holds the link would stay open over the next page. */
function closeMenuOf(link: Element) {
  link.closest('[role="menu"], [role="dialog"]')?.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
}

/**
 * Asks before a page with unsaved changes is left: "Enregistrer et quitter", "Quitter sans
 * enregistrer", "Rester". Links are caught before Next.js follows them, wherever they are in
 * the dashboard; "Back" too, in the browsers that allow it. On a reload or a closed tab, the
 * browser asks with its own words.
 */
export function LeaveGuard({ isDirty, onSave, onDiscard, saveLabel }: LeaveGuardProps) {
  const { t } = useTranslation("content");
  const router = useRouter();
  const [departure, setDeparture] = useState<{ go: () => void } | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const isLeaving = useRef(false);
  /** Photos that are not in the form yet, but will be in a moment. */
  const isWaiting = useArePhotosInPreparation();
  const isGuarding = isDirty || isWaiting;

  useEffect(() => {
    if (!isGuarding) return;
    isLeaving.current = false;

    const onClick = (event: MouseEvent) => {
      const link = followedLink(event);
      if (!link) return;
      event.preventDefault();
      event.stopPropagation();
      closeMenuOf(link);
      const path = link.pathname + link.search + link.hash;
      setDeparture({ go: () => router.push(path) });
    };

    const navigation = navigationApi();
    const onNavigate = (event: Event) => {
      const { navigationType, destination, cancelable } = event as NavigateEvent;
      if (navigationType !== "traverse" || !cancelable || isLeaving.current || isThisPage(new URL(destination.url))) return;
      event.preventDefault();
      setDeparture({ go: () => navigation?.traverseTo(destination.key) });
    };

    const onUnload = (event: BeforeUnloadEvent) => event.preventDefault();

    window.addEventListener("click", onClick, { capture: true });
    window.addEventListener("beforeunload", onUnload);
    navigation?.addEventListener("navigate", onNavigate);
    return () => {
      window.removeEventListener("click", onClick, { capture: true });
      window.removeEventListener("beforeunload", onUnload);
      navigation?.removeEventListener("navigate", onNavigate);
    };
  }, [isGuarding, router]);

  const leave = () => {
    isLeaving.current = true;
    setDeparture(null);
    departure?.go();
  };

  const discard = () => {
    onDiscard?.();
    leave();
  };

  const save = async () => {
    setIsSaving(true);
    const isSaved = await onSave().catch(() => false);
    setIsSaving(false);
    if (isSaved) leave();
    else setDeparture(null);
  };

  return (
    <AlertDialog open={departure !== null} onOpenChange={(open) => !open && !isSaving && setDeparture(null)}>
      <AlertDialogContent className="max-w-[480px]">
        <AlertDialogHeader>
          <AlertDialogTitle>{t("leave.title")}</AlertDialogTitle>
          <AlertDialogDescription>{t("leave.description")}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="max-sm:flex-col-reverse max-sm:items-stretch max-sm:[&>button]:flex-none">
          <AlertDialogCancel asChild>
            <Button variant="ghost" disabled={isSaving} className="sm:mr-auto">
              {t("leave.stay")}
            </Button>
          </AlertDialogCancel>
          <Button variant="outline" disabled={isSaving} onClick={discard}>
            {t("leave.discard")}
          </Button>
          <Button isLoading={isSaving || isWaiting} onClick={() => void save()}>
            {saveLabel ?? t("leave.save")}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
