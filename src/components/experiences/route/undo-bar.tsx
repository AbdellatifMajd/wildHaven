"use client";

import { Undo2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { cn } from "@/utils/cn";
import type { Itinerary } from "./use-itinerary";

/**
 * Says what was just done, above the bar of the form, with a way back as long as nothing else has
 * changed. Next to the map, it stays under the list: the questions about the map are never covered.
 */
export function UndoBar({ itinerary: { message, canUndo, undo, idOf } }: { itinerary: Itinerary }) {
  const { t } = useTranslation("route");
  return (
    <div
      className={cn(
        canUndo &&
          "sticky bottom-20 z-10 flex max-w-full items-center gap-3 self-center rounded-md border bg-background py-1.5 pr-1.5 pl-3 shadow-popover @4xl:max-w-[calc(100%-28rem)] @4xl:self-start [@media(height<30rem)]:bottom-2",
      )}
    >
      <p role="status" className={cn("min-w-0 text-13 break-words", !canUndo && "sr-only")}>
        {message}
      </p>
      {canUndo && (
        <Button type="button" variant="outline" size="sm" id={idOf("undo")} onClick={undo}>
          <Undo2 aria-hidden="true" />
          {t("undo")}
        </Button>
      )}
    </div>
  );
}
