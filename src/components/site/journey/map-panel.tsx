"use client";

import { lazy, Suspense, useEffect, useMemo, useState, type ComponentType, type ReactNode } from "react";
import type { Dictionary } from "../i18n";
import { Icon } from "../icon";
import { journeyDays, stopsOnMap, type JourneyStop } from "./journey";
import type { JourneyMapProps, JourneySelection, MapProblem } from "./journey-map";
import { stayInFrame } from "./stay-in-frame";

/**
 * Map of a trip. The page shows a sketch of the confirmed places, drawn on the server; the
 * interactive map, its library and its background are only downloaded when the visitor asks for them.
 */

/** Stands in for the map when its code cannot be downloaded (visitor offline). */
function MissingMap({ onProblem }: JourneyMapProps) {
  useEffect(() => onProblem("map"), [onProblem]);
  return null;
}

const JourneyMap = lazy<ComponentType<JourneyMapProps>>(() =>
  import("./journey-map").catch(() => ({ default: MissingMap })),
);

export type MapLabels = Dictionary["map"];
/** A stop, and what is known of it in one line: "Day 2 · On foot · 4.9 km". */
export type PanelStop = JourneyStop & { facts: string };

function CurrentStop({
  stops,
  current,
  labels,
  onChoose,
}: {
  stops: readonly PanelStop[];
  current: PanelStop;
  labels: MapLabels;
  onChoose: (stop: PanelStop) => void;
}) {
  const index = stops.indexOf(current);
  const step = (to: number, label: string, icon: "back" | "arrow") => (
    <button type="button" className="map-step" aria-label={label} disabled={!stops[to]} onClick={() => onChoose(stops[to])}>
      <Icon name={icon} />
    </button>
  );
  return (
    <div className="map-stop">
      {step(index - 1, labels.previous, "back")}
      <div aria-live="polite">
        <strong>
          {current.number}. {current.name}
        </strong>
        {current.facts && <p>{current.facts}</p>}
        {current.description && <p>{current.description}</p>}
      </div>
      {step(index + 1, labels.next, "arrow")}
    </div>
  );
}

export function MapPanel({
  stops,
  labels,
  days,
  startUrl,
  sketch,
  legend,
}: {
  stops: readonly PanelStop[];
  labels: MapLabels;
  /** Name of each day that has a stop: { 1: "Day 1", 2: "Day 2" }. */
  days: Readonly<Record<number, string>>;
  /** The starting point in Google Maps, when it is confirmed. */
  startUrl: string | null;
  sketch: ReactNode;
  legend: ReactNode;
}) {
  const [isOpen, setIsOpen] = useState(false);
  /** 0: the whole trip. */
  const [day, setDay] = useState(0);
  const [selection, setSelection] = useState<JourneySelection>({ id: stops[0].id, zoom: false });
  const [recentre, setRecentre] = useState(0);
  const [problem, setProblem] = useState<MapProblem | null>(null);

  const listed = useMemo(() => stops.filter((stop) => !day || stop.day === day), [stops, day]);
  const mapped = useMemo(() => stopsOnMap(stops, day), [stops, day]);
  const hasMap = isOpen && problem !== "map";
  const current = listed.find((stop) => stop.id === selection.id) ?? listed[0];
  const dayList = journeyDays(stops);

  const chooseDay = (next: number) => {
    setDay(next);
    const first = stops.find((stop) => !next || stop.day === next);
    if (first) setSelection({ id: first.id, zoom: false });
  };

  /** A pin that stands for several stops goes from one to the next, within the chosen day. */
  const choosePin = (pinned: readonly JourneyStop[]) => {
    const ofDay = pinned.filter((stop) => !day || stop.day === day);
    const choices = ofDay.length > 0 ? ofDay : pinned;
    const stop = choices[(choices.findIndex(({ id }) => id === selection.id) + 1) % choices.length];
    if (day) setDay(stop.day);
    setSelection({ id: stop.id, zoom: true });
  };

  return (
    <div className="map-box" role="group" aria-label={labels.controls.title} tabIndex={-1}>
      {hasMap && dayList.length > 1 && (
        <div className="map-days" role="group" aria-label={labels.dayFilter}>
          {[0, ...dayList].map((item) => (
            <button key={item} type="button" aria-pressed={day === item} onClick={() => chooseDay(item)}>
              {item === 0 ? labels.wholeTrip : days[item]}
            </button>
          ))}
        </div>
      )}
      <div className="map-frame">
        {hasMap ? (
          <Suspense
            fallback={
              <>
                {sketch}
                <p className="map-status">{labels.loading}</p>
              </>
            }
          >
            <JourneyMap
              stops={mapped}
              selection={selection}
              recentre={recentre}
              labels={labels}
              onPin={choosePin}
              onProblem={setProblem}
            />
          </Suspense>
        ) : (
          sketch
        )}
        {problem && (
          <p className="map-status" role="status">
            {problem === "map" ? labels.noMap : labels.noBasemap}
          </p>
        )}
      </div>
      {hasMap && (
        <CurrentStop
          stops={listed}
          current={current}
          labels={labels}
          onChoose={(stop) => setSelection({ id: stop.id, zoom: true })}
        />
      )}
      <div className="map-foot">
        {!isOpen && (
          <button
            type="button"
            className="pill pill-dark"
            onClick={({ currentTarget }) => {
              stayInFrame(currentTarget);
              setIsOpen(true);
            }}
          >
            {labels.open}
          </button>
        )}
        {legend}
        {hasMap && (
          <button type="button" className="more" onClick={() => setRecentre((count) => count + 1)}>
            {labels.recentre}
          </button>
        )}
        {startUrl && (
          <a className="more" href={startUrl} target="_blank" rel="noopener">
            {labels.startLink}
          </a>
        )}
      </div>
    </div>
  );
}

type GoogleMapPanelProps = {
  src: string;
  /** The same map on Google's own site. */
  pageUrl: string | null;
  privacyUrl: string;
  title: string;
  labels: MapLabels;
  children?: ReactNode;
};

/** A map made with Google My Maps. Google is only asked for it, and may only set its cookies, when the visitor wants it. */
export function GoogleMapPanel({ src, pageUrl, privacyUrl, title, labels, children }: GoogleMapPanelProps) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <div className="map-box" role="group" aria-label={title} tabIndex={-1}>
      <div className="map-frame">
        {isOpen ? (
          <iframe className="map-google" src={src} title={title} allowFullScreen />
        ) : (
          <>
            {children}
            <div className={children ? "map-ask map-ask-over" : "map-ask"}>
              <button
                type="button"
                className="pill pill-dark"
                onClick={({ currentTarget }) => {
                  stayInFrame(currentTarget);
                  setIsOpen(true);
                }}
              >
                {labels.openGoogle}
              </button>
              <p>
                {labels.googleNote}{" "}
                <a href={privacyUrl} target="_blank" rel="noopener">
                  {labels.googlePrivacy}
                </a>
                {pageUrl && (
                  <>
                    {" · "}
                    <a href={pageUrl} target="_blank" rel="noopener">
                      {labels.googleLink}
                    </a>
                  </>
                )}
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
