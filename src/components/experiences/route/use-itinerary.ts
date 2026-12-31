"use client";

import { useState } from "react";
import { flushSync } from "react-dom";
import { useTranslation } from "react-i18next";
import type { MapFocus } from "@/components/map/map-canvas";
import type { ExperienceTexts } from "@/modules/experiences/experience.texts";
import type { MapStop, TravelMode } from "@/modules/experiences/map.schema";
import type { MapPlace } from "@/modules/places/place.schema";
import { CONTENT_LOCALES, type ContentLocale } from "@/modules/shared/content.schema";
import type { LngLat } from "@/utils/geo";
import type { ExperienceFormApi } from "../form/use-experience-form";
import { withStops, type MapValues } from "../map/map-model";
import {
  addStop,
  byHand,
  confirmStop,
  describeStop,
  fromPlace,
  moveStop,
  nameOnly,
  nextSpot,
  placeStop,
  removeStop,
  renameStop,
  returnToStart,
  stopName,
  stopsOfDay,
  type NewPlace,
  type Spot,
} from "../map/stops";
import { hasOnlyNewPaths, withPathsOf } from "../map/tracing";
import { confirmWays, removeRoute, setMode, waysOf, type KnownWays } from "../map/ways";
import { followEnds, formerEnds } from "./ends";
import { focusOf, focusOnTrip, stillThere, toConfirm, type Shown } from "./shown";

/** Where the search is open: for a new place at `spot`, or for the position of `id`. */
export type SearchTarget = { spot: Spot; name?: string } | { id: string };

/** On a phone, the list and the map are shown one at a time. */
export type RouteView = "list" | "map";

/** The last change that can be taken back, as long as nothing but paths has come since. `id`: the place that it was about. */
type LastChange = { before: MapValues; after: MapValues; ends: Ends; id?: string };
/** The texts of the language being written, when the meeting point and the end followed the places. */
type Ends = { locale: ContentLocale; before: ExperienceTexts; after: ExperienceTexts };

const today = () => new Date().toISOString().slice(0, 10);

/**
 * The itinerary being built: its places day by day, what the map shows and asks, and the way back
 * after a mistake. A control that goes away always gives the focus to the next one to use.
 */
export function useItinerary(api: ExperienceFormApi) {
  const { t } = useTranslation("route");
  const { form, opened, errors, locale, update, fieldId, tracing } = api;
  const { map } = form;
  const { stops } = map;

  /** The ways seen since the page was opened: they come back when two places are neighbours again. */
  const [known, setKnown] = useState<KnownWays>(new Map());
  const [lastChange, setLastChange] = useState<LastChange | null>(null);
  /** What was just done, said to everybody. */
  const [message, setMessage] = useState("");
  const [asked, setShown] = useState<Shown | null>(null);
  /** Control of the list to go back to, once the question next to the map is answered. */
  const [back, setBack] = useState<string | null>(null);
  const [focus, setFocus] = useState<MapFocus | null>(null);
  const [search, setSearch] = useState<SearchTarget | null>(null);
  const [view, setView] = useState<RouteView>("list");

  // A field to correct is in the list: on a phone, the map would hide it.
  const [seenErrors, setSeenErrors] = useState(errors);
  if (errors !== seenErrors) {
    setSeenErrors(errors);
    if (Object.keys(errors).length > 0) setView("list");
  }

  const shown = stillThere(asked, stops);
  const undoable = lastChange && hasOnlyNewPaths(lastChange.after, map) ? lastChange : null;
  const days = Math.max(form.days, ...stops.map(({ day }) => day), ...CONTENT_LOCALES.map((language) => form.texts[language].itinerary.length));

  const idOf = (part: string) => `${fieldId("map")}.${part}`;
  const nameOf = (id: string) => {
    const stop = stops.find((other) => other.id === id);
    return stop ? stopName(stop, locale) : "";
  };

  /** Shows the change, then moves to the first of these controls that is on the screen. The focus never leaves the step. */
  const go = (act: () => void, ...parts: string[]) => {
    flushSync(act);
    const controls = parts.map((part) => document.getElementById(idOf(part)));
    const next = controls.find((control) => control?.offsetParent && !control.matches(":disabled"));
    const { activeElement } = document;
    // On a phone, scrolling to the whole pane would hide the map that it speaks of.
    if (next) next.focus({ preventScroll: next.id === idOf("pane") });
    else if (!(activeElement instanceof HTMLElement && activeElement.offsetParent)) document.getElementById(fieldId("map"))?.focus({ preventScroll: true });
  };

  /** "jour 2, après « Aremd »". The place that moves (`id`) is not its own neighbour. */
  const spotText = ({ day, index }: Spot, list: readonly MapStop[] = stops, id?: string) => {
    const before = stopsOfDay(list, day).filter((stop) => stop.id !== id)[index - 1];
    const where = before ? t("spot.after", { name: stopName(before, locale) }) : t("spot.first");
    return days > 1 ? t("spot.day", { day, where }) : where;
  };

  /* ---------- changes ---------- */

  /** Keeps another list of places. What is worth a message can be taken back. */
  const change = (next: MapStop[], done = "", id?: string) => {
    const after = withStops(map, next);
    const written = form.texts[locale];
    const ends = { locale, before: written, after: followEnds(written, locale, stops, next) };
    setKnown(new Map([...known, ...waysOf(stops)]));
    setMessage(done);
    setLastChange(done ? { before: map, after, ends, id } : null);
    update(({ texts }) => ({ map: after, texts: { ...texts, [locale]: ends.after } }), "map");
  };

  const undo = () => {
    if (!undoable) return;
    const { before, after, ends, id } = undoable;
    /** The place that leaves again: on a phone, the map has nothing more to show of it. */
    const added = before.stops.some((stop) => stop.id === id) ? undefined : after.stops.find((stop) => stop.id === id);
    go(() => {
      setLastChange(null);
      setMessage(t("done.undone"));
      if (added) setView("list");
      update(({ texts, map: now }) => ({ map: withPathsOf(before, now), texts: { ...texts, [ends.locale]: formerEnds(texts[ends.locale], ends.before, ends.after) } }), "map");
    }, ...(id ? [id] : []), `add.${added?.day ?? 1}`, "search", "pane");
  };

  /* ---------- the question next to the map ---------- */

  /** Shows something next to the map and moves to it. `from`: control to go back to after the answer. */
  const open = (next: Shown, from: string | null = null, list: readonly MapStop[] = stops) =>
    go(
      () => {
        setShown(next);
        setBack(from);
        setSearch(null);
        setView("map");
        setFocus(focusOf(next, list));
      },
      "answer",
      "pane",
    );

  /** After the answer: back to the list when the question came from there, or on to what is next. */
  const close = (next: Shown | null, act: () => void = () => undefined) =>
    go(
      () => {
        act();
        setShown(next);
        setBack(null);
        if (back) setView("list");
      },
      ...(back ? [back] : []),
      "next",
      "pane",
    );

  /** The place on which the list and the map agree. The keyboard only leaves the list for a question. */
  const select = (id: string) => {
    const stop = stops.find((other) => other.id === id);
    if (!stop) return;
    if (!stop.verified) return open({ kind: "place", id }, id);
    go(
      () => {
        setShown({ kind: "place", id });
        setBack(null);
        setView("map");
        setFocus(focusOf({ kind: "place", id }, stops));
      },
      id,
      "pane",
    );
  };

  /** A pin was brought somewhere else: nothing changes before a yes. */
  const movePin = (id: string, moved: LngLat) => go(() => setShown({ kind: "place", id, moved }), "answer");

  /** What nobody confirmed yet, and the one that follows what is shown. */
  const pending = toConfirm(stops, (stop) => tracing.stateOf(stop) === "tracing");
  const at = pending.findIndex((item) => (item.kind === "place" ? shown?.kind === "place" && item.id === shown.id : shown?.kind === "ways"));
  const next = pending.length === 1 && at === 0 ? undefined : pending[(at + 1) % pending.length];
  const showNext = () => next && open(next);

  /** "C'est bien ici". `position`: where the pin was brought, or what the fixed one points to. */
  const confirmPlace = (position?: LngLat) => {
    const source = t("note.byHand", { date: today() });
    if (shown?.kind === "aim" && shown.spot && position) {
      const id = crypto.randomUUID();
      const next = addStop(stops, id, shown.spot, byHand(shown.name, position, source, locale), known);
      return close({ kind: "place", id }, () => {
        change(next, t("done.added", { name: shown.name }), id);
        setFocus(focusOnTrip(next));
      });
    }
    if (!shown || shown.kind === "ways" || !shown.id) return;
    const { id } = shown;
    const next = position ? placeStop(stops, id, { position, source, verified: true }) : confirmStop(stops, id);
    close({ kind: "place", id }, () => {
      change(next, t(position ? "done.placed" : "done.confirmed", { name: nameOf(id) }), id);
      setFocus(focusOnTrip(next));
    });
  };

  /** "Annuler", "Pas encore": what was moved or put is forgotten. */
  const cancel = () => {
    if (shown?.kind === "place") go(() => setShown({ kind: "place", id: shown.id }), "answer", "pane");
    else if (shown?.kind === "aim" && shown.spot) openSearch({ spot: shown.spot, name: shown.name });
    else close(shown?.kind === "aim" && shown.id ? { kind: "place", id: shown.id } : null);
  };

  /* ---------- places ---------- */

  const openSearch = (target: SearchTarget) =>
    go(() => {
      setSearch(target);
      setShown(null);
      setView("list");
    }, "search");

  /** The control from which a search was opened. */
  const openerOf = (target: SearchTarget) => ("id" in target ? target.id : `add.${target.spot.day}`);

  const closeSearch = () => search && go(() => setSearch(null), openerOf(search));

  /** A new place. The map asks whether it is the right one, unless somebody already said so. */
  const add = (spot: Spot, place: NewPlace) => {
    const id = crypto.randomUUID();
    const next = addStop(stops, id, spot, place, known);
    const done = t("done.added", { name: stopName(place, locale) });
    const opener = `add.${spot.day}`;
    if (place.position && !place.verified) {
      flushSync(() => change(next, done, id));
      return open({ kind: "place", id }, opener, next);
    }
    go(() => {
      change(next, done, id);
      setSearch(null);
      setShown({ kind: "place", id });
      setFocus(focusOnTrip(next));
    }, opener, id);
  };

  /** A result of the search. */
  const choose = (target: SearchTarget, place: MapPlace) => {
    const found = fromPlace(place, locale);
    if ("spot" in target) return add(target.spot, found);
    const { id } = target;
    const next = placeStop(stops, id, { position: place.position, source: place.source, verified: found.verified });
    const done = t("done.placed", { name: nameOf(id) });
    if (!found.verified) {
      flushSync(() => change(next, done, id));
      return open({ kind: "place", id }, id, next);
    }
    go(() => {
      change(next, done, id);
      setSearch(null);
      setShown({ kind: "place", id });
      setFocus(focusOnTrip(next));
    }, id);
  };

  /** The place goes under the fixed pin of the map. */
  const placeByHand = (target: SearchTarget, name: string) => {
    if ("id" in target) aimAt(target.id, target.id);
    else open({ kind: "aim", spot: target.spot, name }, `add.${target.spot.day}`);
  };
  const aimAt = (id: string, from: string | null = null) => open({ kind: "aim", id, name: nameOf(id) }, from);

  const remove = (id: string) =>
    go(() => {
      setSearch(null);
      change(removeStop(stops, id, known), t("done.removed", { name: nameOf(id) }), id);
    }, "undo");

  const move = (id: string, spot: Spot, ...focusOn: string[]) =>
    go(() => {
      const next = moveStop(stops, id, spot, known);
      change(next, t("done.moved", { name: nameOf(id), where: spotText(spot, next, id) }), id);
    }, ...focusOn);

  /** "Monter" (-1), "Descendre" (1). The first place has no "up", the last one no "down". */
  const step = (id: string, by: 1 | -1) => {
    const spot = nextSpot(stops, id, by, days);
    const [same, other] = by === -1 ? ["up", "down"] : ["down", "up"];
    if (spot) move(id, spot, `${id}.${same}`, `${id}.${other}`);
  };

  const backToStart = () => {
    const id = crypto.randomUUID();
    const next = returnToStart(stops, id, days, known);
    go(() => change(next, t("done.added", { name: stopName(stops[0], locale) }), id), id);
  };

  const isNew = (id: string) => !opened.map.stops.some((stop) => stop.id === id);

  /* ---------- paths ---------- */

  /** "Oui, c'est notre chemin". */
  const confirmPaths = (ids: readonly string[]) =>
    close(shown, () => change(confirmWays(stops, ids), t("done.pathsConfirmed", { count: ids.length })));

  /** The link takes its place: nobody looks for another path before it is asked. */
  const removePath = (id: string) =>
    close(null, () => {
      tracing.leave(id);
      change(removeRoute(stops, id), t("done.pathRemoved", { name: nameOf(id) }), id);
    });

  /** The button goes away as soon as it is used. */
  const trace = (ids: readonly string[], ...focusOn: string[]) => go(() => tracing.trace(ids), ...focusOn);

  return {
    tracing,
    stops,
    days,
    locale,
    shown,
    focus,
    search,
    view,
    pending,
    hasNext: !!next,
    message,
    canUndo: !!undoable,
    idOf,
    nameOf,
    spotText,
    setView,
    undo,
    open,
    select,
    showNext,
    movePin,
    confirmPlace,
    confirmPaths,
    cancel,
    openSearch,
    closeSearch,
    choose,
    addNameOnly: (spot: Spot, name: string) => add(spot, nameOnly(name, locale)),
    placeByHand,
    aimAt,
    remove,
    move,
    step,
    backToStart,
    rename: (id: string, name: string) => change(renameStop(stops, id, locale, name, isNew(id))),
    describe: (id: string, text: string) => change(describeStop(stops, id, locale, text)),
    setMode: (id: string, mode: TravelMode | null) => change(setMode(stops, id, mode)),
    removePath,
    trace,
  };
}

export type Itinerary = ReturnType<typeof useItinerary>;
