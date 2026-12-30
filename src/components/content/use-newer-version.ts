"use client";

import { useState } from "react";
import { flushSync } from "react-dom";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { listInWords } from "@/components/experiences/form/list-in-words";
import type { Change } from "@/hooks/form-changes";
import { useErrorMessage } from "@/hooks/use-error-message";
import { focusField, focusPage } from "@/utils/focus-field";

type NewerVersionOptions<D> = {
  /** What the form was opened on; nothing for a new page. */
  saved: D | undefined;
  /** The page as it is stored now. */
  read: (id: string) => Promise<D>;
  /** See `useFormSession`. */
  rebase: (newer: D) => readonly Change[];
  /** What a change is about, in words. */
  nameOf: (path: readonly string[]) => string;
  noticeId: string;
};

/**
 * A page that was saved elsewhere since it was opened here (the API answers CHANGED): nothing is
 * saved and `NewerVersionNotice` says so. `takeIn` opens the new version with what was typed here
 * put back on it, and names what was changed on both sides.
 */
export function useNewerVersion<D extends { id: string }>({ saved, read, rebase, nameOf, noticeId }: NewerVersionOptions<D>) {
  const { t, i18n } = useTranslation("content");
  const errorMessage = useErrorMessage();
  /** What the form was opened on when its save was refused: the notice goes away with it. */
  const [refused, setRefused] = useState<D>();
  const [isReading, setIsReading] = useState(false);

  return {
    noticeId,
    isRefused: refused !== undefined && refused === saved,
    isReading,
    refuse: () => {
      flushSync(() => setRefused(saved));
      focusField(noticeId);
    },
    takeIn: async () => {
      if (!saved) return;
      setIsReading(true);
      try {
        const names = new Set(rebase(await read(saved.id)).map(({ path }) => nameOf(path)));
        focusPage();
        if (names.size === 0) toast.success(t("newer.done"));
        // Read before it goes away: what the other person wrote is no longer on the screen.
        else toast.warning(t("newer.done"), { description: t("newer.clashes", { list: listInWords([...names], i18n.language) }), duration: Infinity });
      } catch (error) {
        toast.error(errorMessage(error));
      } finally {
        setIsReading(false);
      }
    },
  };
}

export type NewerVersion = ReturnType<typeof useNewerVersion>;
