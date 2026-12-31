"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useGetKnownPlacesQuery, useLazyComputeTrackQuery } from "@/components/map/places-api";
import type { ComputedTrack } from "@/lib/routing";
import type { MapStop } from "@/modules/experiences/map.schema";
import type { ExperienceForm } from "../form/model";
import { withStops } from "../map/map-model";
import { untracedWays, wayKeys, withTrack, type Way } from "../map/tracing";

/** A save does not wait longer than this for the paths. */
const PATIENCE_MS = 20_000;

/** `possible`: nobody asked for this path yet, the trip was stored without it. */
type TracingState = "tracing" | "failed" | "possible";

type Values = { opened: ExperienceForm; form: ExperienceForm; update: (change: (form: ExperienceForm) => Partial<ExperienceForm>) => void };

const today = () => new Date().toISOString().slice(0, 10);
const NO_KEYS: ReadonlySet<string> = new Set();
const without = (keys: ReadonlySet<string>, gone: readonly string[]) => new Set([...keys].filter((key) => !gone.includes(key)));

/**
 * Draws the path between two places as soon as both are confirmed, one at a time: the routing
 * service is shared with others. It belongs to the form and not to the step of the itinerary, so
 * that a path is still found once somebody has gone on to the next step.
 *
 * What was stored is not touched by itself: opening a trip changes nothing in it.
 */
export function useTracing({ opened, form, update }: Values) {
  const { t } = useTranslation("route");
  const { stops } = form.map;
  const [compute] = useLazyComputeTrackQuery();
  const { data: known } = useGetKnownPlacesQuery(undefined, { skip: stops.length < 2 });

  /** The ways that are left as they are: stored that way, already answered, or without their path since somebody took it away. */
  const [settled, setSettled] = useState<ReadonlySet<string>>(() => new Set(wayKeys(opened.map.stops)));
  const [failed, setFailed] = useState(NO_KEYS);
  const [isFinishing, setIsFinishing] = useState(false);

  const [seen, setSeen] = useState(opened);
  if (seen !== opened) {
    setSeen(opened);
    setSettled(new Set([...settled, ...wayKeys(opened.map.stops)]));
  }

  const untraced = known?.canCompute ? untracedWays(stops) : [];
  const queue = untraced.filter(({ key }) => !settled.has(key));
  const next = queue[0];
  const nextKey = next?.key;

  const settle = (way: Way, track?: ComputedTrack) => {
    const source = track && t("note.computed", { service: track.service, date: today() });
    const isFound = !!track && !!source && !!withTrack(stops, way, track, source);
    setSettled(new Set([...settled, way.key]));
    if (isFound) update(({ map }) => ({ map: withStops(map, withTrack(map.stops, way, track, source) ?? map.stops) }));
    else setFailed(new Set([...failed, way.key]));
  };

  const latest = useRef({ next, settle });
  useEffect(() => {
    latest.current = { next, settle };
  });

  useEffect(() => {
    const way = latest.current.next;
    if (!nextKey || !way) return;
    let isDropped = false;
    const request = compute({ from: way.from.join(), to: way.to.join(), mode: way.mode }, true);
    void request.then(({ data }) => {
      if (!isDropped) latest.current.settle(way, data);
    });
    return () => {
      isDropped = true;
      request.abort();
    };
  }, [nextKey, compute]);

  /** Whoever saves meanwhile waits for the last answer. */
  const waiting = useRef<(() => void) | null>(null);
  useEffect(() => {
    if (!nextKey) waiting.current?.();
  }, [nextKey]);

  const finish = async () => {
    if (!next) return;
    setIsFinishing(true);
    const isDone = await new Promise<boolean>((resolve) => {
      const timer = setTimeout(() => resolve(false), PATIENCE_MS);
      waiting.current = () => {
        clearTimeout(timer);
        resolve(true);
      };
    });
    waiting.current = null;
    // The others keep their link; "Tracer le chemin" asks for them again.
    if (!isDone) setSettled((current) => new Set([...current, ...queue.map(({ key }) => key)]));
    setIsFinishing(false);
  };

  const stateOf = ({ id }: Pick<MapStop, "id">): TracingState | null => {
    const way = untraced.find((other) => other.id === id);
    if (!way) return null;
    if (!settled.has(way.key)) return "tracing";
    return failed.has(way.key) ? "failed" : "possible";
  };

  return {
    canTrace: !!known?.canCompute,
    /** How many paths are still being looked for. */
    left: queue.length,
    isFinishing,
    finish,
    stateOf,
    /** Without a path yet, and nobody asked for it: the ways of a trip that was stored that way. */
    possible: untraced.filter(({ key }) => settled.has(key) && !failed.has(key)).map(({ id }) => id),
    /** Asks for the paths to these places, again or for the first time. */
    trace: (ids: readonly string[]) => {
      const keys = untraced.filter(({ id }) => ids.includes(id)).map(({ key }) => key);
      setSettled(without(settled, keys));
      setFailed(without(failed, keys));
    },
    /** Looks for no path to this place, as long as nobody asks for it. */
    leave: (id: string) => {
      const key = wayKeys(stops)[stops.findIndex((stop) => stop.id === id) - 1];
      if (key) setSettled(new Set([...settled, key]));
    },
  };
}

export type Tracing = ReturnType<typeof useTracing>;
