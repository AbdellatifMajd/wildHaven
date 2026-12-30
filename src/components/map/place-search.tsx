"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { CircleCheck, Loader2, MapPin, Plus, Search } from "lucide-react";
import { useTranslation } from "react-i18next";
import { FormField } from "@/components/shared/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { placeName } from "@/modules/places/place.match";
import type { MapPlace } from "@/modules/places/place.schema";
import { cn } from "@/utils/cn";
import type { LngLat } from "@/utils/geo";
import { fieldA11y } from "@/utils/validation";
import { usePlaceSearch } from "./use-place-search";

type PlaceSearchProps = {
  /** id of the field; the list and its options derive theirs from it. */
  id: string;
  label: string;
  hint?: string;
  error?: string;
  /** Name already known, to be looked for at once. */
  initialQuery?: string;
  /** The results around this point come first. */
  near?: LngLat;
  onChoose: (place: MapPlace) => void;
  /** The user prefers to show the place on the map; `name` is what was typed. */
  onPlaceByHand: (name: string) => void;
  /** The name is enough for the moment. Absent: a position is needed. */
  onNameOnly?: (name: string) => void;
  onCancel?: () => void;
};

/**
 * Search of a place with suggestions while its name is typed (combobox: arrows, Enter, Escape).
 * Putting it on the map by hand is always offered: the search can be off, or not know the place.
 */
export function PlaceSearch({ id, label, hint, error, initialQuery = "", near, onChoose, onPlaceByHand, onNameOnly, onCancel }: PlaceSearchProps) {
  const { t, i18n } = useTranslation("route");
  const [query, setQuery] = useState(initialQuery);
  const [activeId, setActiveId] = useState<string | null>(null);
  const { places, isSearching, hasFailed, searchWider } = usePlaceSearch(query, near);
  const root = useRef<HTMLDivElement>(null);

  // The places open under the field, where the bar of the form and the keyboard of a telephone hide them.
  useEffect(() => {
    if (places.length === 0) return;
    const hasKeyboard = window.matchMedia("(pointer: coarse)").matches;
    root.current?.scrollIntoView({ block: hasKeyboard ? "start" : "nearest" });
  }, [places.length]);

  const name = query.trim();
  const active = places.findIndex((place) => place.id === activeId);
  const optionId = (index: number) => `${id}-option-${index}`;
  const isUnknown = name.length > 1 && places.length === 0 && !isSearching && !hasFailed;

  const move = (step: 1 | -1) => {
    if (places.length === 0) return;
    const from = active < 0 && step < 0 ? 0 : active;
    const next = (from + step + places.length) % places.length;
    setActiveId(places[next].id);
    document.getElementById(optionId(next))?.scrollIntoView({ block: "nearest" });
  };

  const handleKey = (event: KeyboardEvent) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      move(event.key === "ArrowDown" ? 1 : -1);
    } else if (event.key === "Enter") {
      // The field is inside a form: Enter chooses or searches, it never sends it.
      event.preventDefault();
      if (active >= 0) onChoose(places[active]);
      else searchWider?.();
    } else if (event.key === "Escape" && (query || onCancel)) {
      event.stopPropagation();
      if (query) setQuery("");
      else onCancel?.();
    }
  };

  return (
    <div ref={root} className="grid scroll-mt-14 grid-cols-1 gap-2">
      <FormField id={id} label={label} hint={hint} error={error}>
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            {...fieldA11y(id, { error, hint: !!hint })}
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={places.length > 0}
            aria-controls={`${id}-list`}
            aria-activedescendant={active >= 0 ? optionId(active) : undefined}
            autoComplete="off"
            enterKeyHint="search"
            maxLength={120}
            placeholder={t("search.placeholder")}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={handleKey}
            className="px-8"
          />
          {isSearching && (
            <Loader2
              className="absolute top-1/2 right-2.5 size-4 -translate-y-1/2 animate-spin text-muted-foreground"
              aria-hidden="true"
            />
          )}
        </div>
      </FormField>

      <ul
        id={`${id}-list`}
        role="listbox"
        aria-label={t("search.results")}
        className={cn("max-h-80 divide-y overflow-y-auto rounded-md border", places.length === 0 && "hidden")}
      >
        {places.map((place, index) => (
          <li
            key={place.id}
            id={optionId(index)}
            role="option"
            aria-selected={index === active}
            onClick={() => onChoose(place)}
            onMouseMove={() => setActiveId(place.id)}
            className={cn("min-h-11 cursor-pointer px-3 py-1.5", index === active && "bg-accent")}
          >
            <span className="flex items-baseline justify-between gap-3">
              <span className="min-w-0 text-13 font-medium">{placeName(place, i18n.language)}</span>
              {place.origin !== "found" && (
                <span className="flex shrink-0 items-center gap-1 text-xs text-foreground-secondary">
                  {place.origin === "confirmed" && <CircleCheck className="size-3.5 text-success" aria-hidden="true" />}
                  {t(`search.${place.origin}`)}
                </span>
              )}
            </span>
            <span className="block text-xs text-foreground-secondary">
              {[t(`kinds.${place.kind}`), place.area].filter(Boolean).join(" · ")}
            </span>
          </li>
        ))}
      </ul>

      <p role="status" className={cn("text-13 text-foreground-secondary", !isUnknown && !hasFailed && "sr-only")}>
        {hasFailed
          ? t("search.failed")
          : isUnknown
            ? t("search.none", { name })
            : places.length > 0 && !isSearching && t("search.found", { count: places.length })}
      </p>

      <div className="flex flex-wrap items-center gap-2">
        {searchWider && (
          <Button type="button" variant="outline" size="sm" onClick={searchWider}>
            <Search aria-hidden="true" />
            {t("search.wider")}
          </Button>
        )}
        <Button type="button" variant="outline" size="sm" onClick={() => onPlaceByHand(name)}>
          <MapPin aria-hidden="true" />
          {t("search.byHand")}
        </Button>
        {onNameOnly && name && (
          <Button type="button" variant="outline" size="sm" onClick={() => onNameOnly(name)}>
            <Plus aria-hidden="true" />
            {t("search.nameOnly")}
          </Button>
        )}
        {onCancel && (
          <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
            {t("search.cancel")}
          </Button>
        )}
      </div>
      <p className="text-xs text-muted-foreground">
        {t("search.credit")}{" "}
        <a
          href="https://www.openstreetmap.org/copyright"
          target="_blank"
          rel="noopener"
          className="underline underline-offset-2 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
        >
          {t("search.contributors")}
        </a>
      </p>
    </div>
  );
}
