"use client";

import { useRef } from "react";
import { EllipsisVertical, ListPlus, MapPin, Pencil, Search, SlidersHorizontal, TextCursorInput, Trash2, type LucideIcon } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type PlaceMenuProps = {
  id: string;
  name: string;
  hasDescription: boolean;
  /** Null: there are already as many places as the map can hold. */
  onAddAfter: (() => void) | null;
  onRename: () => void;
  onDescribe: () => void;
  onSearch: () => void;
  onPutOnMap: () => void;
  onDetails: () => void;
  onRemove: () => void;
};

type Action = { label: string; Icon: LucideIcon; act: () => void };

/** What can be done with a place, beside moving it. */
export function PlaceMenu({ id, name, hasDescription, onAddAfter, onRename, onDescribe, onSearch, onPutOnMap, onDetails, onRemove }: PlaceMenuProps) {
  const { t } = useTranslation("route");
  // Every action moves the focus: it waits until the menu, which gives it back to its button, is closed.
  const chosen = useRef<(() => void) | null>(null);
  const actions: Action[] = [
    { label: t("place.rename"), Icon: TextCursorInput, act: onRename },
    { label: t(hasDescription ? "place.changeDescription" : "place.describe"), Icon: Pencil, act: onDescribe },
    { label: t("place.putOnMap"), Icon: MapPin, act: onPutOnMap },
    { label: t("place.search"), Icon: Search, act: onSearch },
    ...(onAddAfter ? [{ label: t("place.addAfter"), Icon: ListPlus, act: onAddAfter }] : []),
    { label: t("place.details"), Icon: SlidersHorizontal, act: onDetails },
  ];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="ghost" size="icon" id={id} aria-label={t("place.menu", { name })}>
          <EllipsisVertical aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        // The button keeps the id that the list looks for, in place of the one that the menu gives it.
        aria-labelledby={id}
        onCloseAutoFocus={(event) => {
          const act = chosen.current;
          chosen.current = null;
          if (!act) return;
          event.preventDefault();
          act();
        }}
      >
        {actions.map(({ label, Icon, act }) => (
          <DropdownMenuItem
            key={label}
            onSelect={() => {
              chosen.current = act;
            }}
          >
            <Icon aria-hidden="true" />
            {label}
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          onSelect={() => {
            chosen.current = onRemove;
          }}
        >
          <Trash2 aria-hidden="true" />
          {t("place.remove")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
