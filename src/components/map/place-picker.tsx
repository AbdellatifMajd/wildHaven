"use client";

import { useState } from "react";
import { flushSync } from "react-dom";
import { Check, CircleCheck, Move, Search, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { FormField } from "@/components/shared/form-field";
import { Button } from "@/components/ui/button";
import { placeName } from "@/modules/places/place.match";
import { isInMorocco, roundPoint, type LngLat } from "@/utils/geo";
import { MapFrame } from "./map-frame";
import { PlaceSearch } from "./place-search";

export type PickedPlace = { name: string; position: LngLat };

export type PlacePickerProps = {
  id: string;
  label: string;
  hint?: string;
  value: LngLat | null;
  /** `name`: the place found, or "" for a point put by hand. Null: the position is taken away. */
  onChange: (place: PickedPlace | null) => void;
  error?: string;
};

/** A place that nobody confirmed yet. `position`: null while the map moves under the fixed pin, from `start`. */
type Candidate = { name: string; position: LngLat | null; start?: { position: LngLat } };

/**
 * Position of one place: suggestions while its name is typed, a map to check it or to put it by
 * hand. `onChange` is only called once the user said "C'est bien ici", or took the position away.
 */
export function PlacePicker({ id, label, hint, value, onChange, error }: PlacePickerProps) {
  const { t, i18n } = useTranslation("route");
  const [candidate, setCandidate] = useState<Candidate | null>(null);
  const [isChanging, setIsChanging] = useState(false);
  /** What the fixed pin points to, while a place is put by hand. */
  const [centre, setCentre] = useState<LngLat | null>(null);

  const isSearching = !candidate && (!value || isChanging);
  const shown = candidate ? candidate.position : value;

  /** The control that was used goes away: the next one to use takes the focus. */
  const go = (change: () => void, focusId: string) => {
    flushSync(change);
    document.getElementById(focusId)?.focus();
  };

  const check = (name: string, position: LngLat) =>
    go(() => setCandidate({ name, position, start: { position } }), `${id}-confirm`);

  /** The map comes first then: it is what the keyboard moves too. */
  const placeByHand = (name: string, from: LngLat | null) =>
    go(() => setCandidate({ name, position: null, start: from ? { position: from } : undefined }), id);

  const confirm = (position: LngLat) =>
    go(() => {
      onChange({ name: candidate?.name ?? "", position: roundPoint(position) });
      setCandidate(null);
      setIsChanging(false);
    }, `${id}-change`);

  const giveUp = () =>
    go(() => {
      setCandidate(null);
      setIsChanging(false);
    }, value ? `${id}-change` : id);

  const remove = () => go(() => onChange(null), id);

  if (isSearching) {
    return (
      <PlaceSearch
        id={id}
        label={label}
        hint={hint}
        error={error}
        near={value ?? undefined}
        onChoose={(place) => check(placeName(place, i18n.language), place.position)}
        onPlaceByHand={() => placeByHand("", value)}
        onCancel={value ? giveUp : undefined}
      />
    );
  }

  const isPlacing = !!candidate && !candidate.position;
  const target = candidate?.position ?? centre;
  const isOutside = !!target && !isInMorocco(target);

  return (
    <FormField id={id} label={label} labelFor={null} hint={hint} error={error}>
      <div id={id} role="group" tabIndex={-1} aria-labelledby={`${id}-label`} className="grid grid-cols-1 gap-3 outline-none">
        <MapFrame
          className="h-80"
          pins={shown ? [{ id, label: candidate ? "?" : "✓", title: candidate?.name || label, position: shown, isVerified: !candidate }] : []}
          focus={candidate?.start}
          isPlacing={isPlacing}
          onCentre={setCentre}
        />
        {candidate ? (
          <div className="grid grid-cols-1 gap-2">
            <p className="text-13">
              {candidate.name && <strong className="font-semibold">{candidate.name}. </strong>}
              {t(isOutside ? "problems.outside" : isPlacing ? "confirm.place" : "confirm.question")}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button type="button" id={`${id}-confirm`} disabled={!target || isOutside} onClick={() => target && confirm(target)}>
                <Check aria-hidden="true" />
                {t("confirm.yes")}
              </Button>
              {!isPlacing && (
                <Button type="button" variant="outline" onClick={() => placeByHand(candidate.name, candidate.position)}>
                  <Move aria-hidden="true" />
                  {t("confirm.move")}
                </Button>
              )}
              <Button type="button" variant="ghost" onClick={giveUp}>
                {t("search.cancel")}
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <p className="mr-auto flex items-center gap-1.5 text-13">
              <CircleCheck className="size-4 text-success" aria-hidden="true" />
              {t("confirm.done")}
            </p>
            <Button type="button" variant="outline" size="sm" id={`${id}-change`} onClick={() => go(() => setIsChanging(true), id)}>
              <Search aria-hidden="true" />
              {t("confirm.other")}
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => placeByHand("", value)}>
              <Move aria-hidden="true" />
              {t("confirm.move")}
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={remove}>
              <Trash2 aria-hidden="true" />
              {t("confirm.remove")}
            </Button>
          </div>
        )}
      </div>
    </FormField>
  );
}
