"use client";

import { useState, type KeyboardEvent } from "react";
import { Search } from "lucide-react";
import { useTranslation } from "react-i18next";
import { FormField } from "@/components/shared/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Place } from "@/lib/geocoder";
import { useLazySearchPlacesQuery } from "@/store/api/experiences-api";
import { fieldA11y } from "@/utils/validation";

/**
 * Finds a place by name in OpenStreetMap. It only searches when asked to: the service forbids
 * autocomplete and allows one request per second (see src/lib/geocoder.ts).
 */
export function PlaceSearch({ id, onChoose }: { id: string; onChoose: (place: Place) => void }) {
  const { t } = useTranslation("experiences");
  const [query, setQuery] = useState("");
  const [search, { currentData: places, isFetching, isError }] = useLazySearchPlacesQuery();
  const canSearch = query.trim().length > 1;

  const submit = () => {
    if (canSearch) void search(query.trim(), true);
  };

  // The field is inside the experience's form: Enter searches, it does not save.
  const handleKey = (event: KeyboardEvent) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    submit();
  };

  return (
    <div className="grid gap-2">
      <FormField
        id={id}
        label={t("map.search.label")}
        hint={t("map.search.hint")}
        error={isError ? t("map.search.failed") : undefined}
      >
        <div className="flex gap-2">
          <Input
            {...fieldA11y(id, { hint: true, error: isError ? "failed" : undefined })}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={handleKey}
            placeholder={t("map.search.placeholder")}
          />
          <Button type="button" variant="outline" isLoading={isFetching} disabled={!canSearch} onClick={submit}>
            <Search aria-hidden="true" />
            {t("map.search.action")}
          </Button>
        </div>
      </FormField>
      {places && (
        <ul className="grid gap-1" aria-label={t("map.search.results")} aria-live="polite">
          {places.length === 0 && <li className="text-13 text-muted-foreground">{t("map.search.empty")}</li>}
          {places.map((place) => (
            <li key={place.id}>
              <button
                type="button"
                onClick={() => onChoose(place)}
                className="w-full rounded-md border px-3 py-2 text-left outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/40"
              >
                <span className="block text-13 font-medium">{place.name}</span>
                <span className="block truncate text-xs text-muted-foreground">{place.detail}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
