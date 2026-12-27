"use client";

import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
  type RefObject,
} from "react";
import { flushSync } from "react-dom";
import { getDictionary, type Dictionary, type Locale } from "../i18n";
import { calm } from "../motion";
import { Photo, Rich, Section } from "../parts";
import {
  googleMapsUrl,
  journeyDays,
  journeyModes,
  stopsOnMap,
  type Journey,
  type JourneyLeg,
  type JourneyStop,
} from "./journey";
import type { JourneyMapProps, JourneySelection, MapProblem } from "./journey-map";
import { JourneySketch } from "./journey-sketch";

/**
 * "Explore your journey": the stops of a trip and their map, in step with each other. The
 * list is server-rendered text; the map library and its tiles load when the map is about to be seen.
 */

/** Stands in for the map when its code cannot be downloaded (visitor offline). */
function MissingMap({ onProblem }: JourneyMapProps) {
  useEffect(() => onProblem("map"), [onProblem]);
  return null;
}

const JourneyMap = lazy<ComponentType<JourneyMapProps>>(() =>
  import("./journey-map").catch(() => ({ default: MissingMap })),
);

/** Line of the screen that picks the current stop: lower on phones, where the map covers the top. */
const readingLine = () => (matchMedia("(min-width: 900px)").matches ? "-40% 0px -59% 0px" : "-66% 0px -33% 0px");

/** Calls `onReach` with the stop being read. Returns a function that ignores the scroll caused by a click. */
function useReadStop(list: RefObject<HTMLElement | null>, stops: readonly JourneyStop[], onReach: (id: string) => void) {
  const resumeAt = useRef(0);
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const reached = entries.find((entry) => entry.isIntersecting)?.target as HTMLElement | undefined;
        if (reached?.dataset.stop && performance.now() > resumeAt.current) onReach(reached.dataset.stop);
      },
      { rootMargin: readingLine() },
    );
    list.current?.querySelectorAll("[data-stop]").forEach((item) => observer.observe(item));
    return () => observer.disconnect();
  }, [list, stops, onReach]);
  return useCallback(() => {
    resumeAt.current = performance.now() + 1000;
  }, []);
}

const duration = (minutes: number) => {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return [hours > 0 && `${hours} h`, rest > 0 && `${rest} min`].filter(Boolean).join(" ");
};

/** "On foot · 4.9 km · ↑ 850 m": only what the dashboard gives. */
function legFacts(leg: JourneyLeg, dict: Dictionary) {
  const number = (value: number) => value.toLocaleString(dict.dateLocale, { maximumFractionDigits: 1 });
  return [
    dict.journey.modes[leg.mode],
    leg.distanceKm && `${number(leg.distanceKm)} km`,
    leg.durationMin && duration(leg.durationMin),
    leg.ascentM && `↑ ${number(leg.ascentM)} m`,
    leg.descentM && `↓ ${number(leg.descentM)} m`,
  ]
    .filter(Boolean)
    .join(" · ");
}

function StopItem({
  stop,
  dict,
  withDay,
  isCurrent,
  onShow,
}: {
  stop: JourneyStop;
  dict: Dictionary;
  withDay: boolean;
  isCurrent: boolean;
  onShow: () => void;
}) {
  const facts = [
    withDay && dict.trip.day(stop.day),
    stop.role !== "stop" && dict.journey.roles[stop.role],
    stop.altitudeM && `${stop.altitudeM.toLocaleString(dict.dateLocale)} m`,
  ].filter(Boolean);
  return (
    <li className="journey-stop" data-stop={stop.id} data-current={isCurrent || undefined} data-placed={!!stop.position}>
      <span className="journey-number" aria-hidden="true">
        {stop.number}
      </span>
      <div className="journey-stop-body">
        {stop.leg && <p className="journey-leg">{legFacts(stop.leg, dict)}</p>}
        {facts.length > 0 && <p className="journey-facts">{facts.join(" · ")}</p>}
        <h3>{stop.name}</h3>
        {stop.description && <p>{stop.description}</p>}
        {stop.image && (
          <div className="journey-photo">
            <Photo src={stop.image} alt={stop.name} position="50% 40%" sizes="(min-width: 900px) 340px, 80vw" />
          </div>
        )}
        {stop.position && (
          <button type="button" className="journey-show" aria-label={`${dict.journey.showOnMap}: ${stop.name}`} onClick={onShow}>
            {dict.journey.showOnMap}
          </button>
        )}
      </div>
    </li>
  );
}

/** What each kind of line means. */
function Legend({ stops, dict }: { stops: readonly JourneyStop[]; dict: Dictionary }) {
  return (
    <ul className="journey-legend">
      {journeyModes(stops).map((mode) => (
        <li key={mode}>
          <svg viewBox="0 0 34 8" aria-hidden="true">
            <path className={`route route-${mode}`} d="M2 4H32" />
          </svg>
          {dict.journey.modes[mode]}
        </li>
      ))}
    </ul>
  );
}

export function JourneySection({ journey, locale }: { journey: Journey; locale: Locale }) {
  const dict = getDictionary(locale);
  const text = dict.journey;
  const frame = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLOListElement>(null);
  /** 0: the whole trip. */
  const [day, setDay] = useState(0);
  const [selection, setSelection] = useState<JourneySelection>({ id: journey.stops[0].id, zoom: false });
  const [recentre, setRecentre] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [problem, setProblem] = useState<MapProblem | null>(null);

  const days = journeyDays(journey.stops);
  const listed = useMemo(() => journey.stops.filter((stop) => !day || stop.day === day), [journey, day]);
  const mapped = useMemo(() => stopsOnMap(journey.stops, day), [journey, day]);
  const hasMap = isOpen && problem !== "map";

  const readStop = useCallback((id: string) => setSelection({ id, zoom: false }), []);
  const ignoreScroll = useReadStop(list, listed, readStop);

  const chooseDay = (next: number) => {
    setDay(next);
    const first = journey.stops.find((stop) => !next || stop.day === next);
    if (first) setSelection({ id: first.id, zoom: false });
  };

  // The map opens by itself shortly before it comes into view: a visitor who never scrolls to it downloads nothing.
  useEffect(() => {
    const element = frame.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && setIsOpen(true), { rootMargin: "300px 0px" });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const showOnMap = (id: string) => {
    ignoreScroll();
    setSelection({ id, zoom: true });
    setIsOpen(true);
  };

  /**
   * A pin was clicked: its stop comes into view in the list. A pin that stands for several
   * stops goes from one to the next, within the chosen day.
   */
  const showInList = (pinned: readonly JourneyStop[]) => {
    const ofDay = pinned.filter((stop) => !day || stop.day === day);
    const choices = ofDay.length > 0 ? ofDay : pinned;
    const stop = choices[(choices.findIndex(({ id }) => id === selection.id) + 1) % choices.length];
    ignoreScroll();
    flushSync(() => {
      if (day) setDay(stop.day);
      setSelection({ id: stop.id, zoom: true });
    });
    const item = list.current?.querySelector(`[data-stop="${stop.id}"]`);
    item?.scrollIntoView({ block: "start", behavior: calm() ? "auto" : "smooth" });
  };

  return (
    <Section eyebrow={text.eyebrow} className="journey" title={<Rich text={text.title} />}>
      {days.length > 1 && (
        <div className="tabs" role="group" aria-label={text.dayFilter}>
          {[0, ...days].map((item) => (
            <button key={item} type="button" aria-pressed={day === item} onClick={() => chooseDay(item)}>
              {item === 0 ? text.allDays : dict.trip.day(item)}
            </button>
          ))}
        </div>
      )}
      <div className="journey-grid">
        <div className="journey-side">
          <div ref={frame} className="journey-frame">
            {hasMap ? (
              <Suspense
                fallback={
                  <>
                    <JourneySketch stops={mapped} currentId={selection.id} label={text.sketch} />
                    <p className="journey-status">{text.loading}</p>
                  </>
                }
              >
                <JourneyMap
                  stops={mapped}
                  selection={selection}
                  recentre={recentre}
                  dict={text}
                  onPin={showInList}
                  onProblem={setProblem}
                />
              </Suspense>
            ) : (
              <JourneySketch stops={mapped} currentId={selection.id} label={text.sketch} />
            )}
            {problem && (
              <p className="journey-status" role="status">
                {problem === "map" ? text.noMap : text.noBasemap}
              </p>
            )}
          </div>
          <div className="journey-tools">
            <Legend stops={mapped} dict={dict} />
            {hasMap && (
              <button type="button" className="journey-link" onClick={() => setRecentre((count) => count + 1)}>
                {text.recentre}
              </button>
            )}
            {journey.start && (
              <a className="journey-link" href={googleMapsUrl(journey.start)} target="_blank" rel="noopener">
                {text.startLink}
              </a>
            )}
          </div>
        </div>
        <ol ref={list} className="journey-stops">
          {listed.map((stop) => (
            <StopItem
              key={stop.id}
              stop={stop}
              dict={dict}
              withDay={days.length > 1}
              isCurrent={stop.id === selection.id}
              onShow={() => showOnMap(stop.id)}
            />
          ))}
        </ol>
      </div>
      <p className="journey-note">
        {!journey.isComplete && (
          <>
            <strong>{text.illustrative}.</strong> {text.illustrativeNote}{" "}
          </>
        )}
        {text.orientation}{" "}
        <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">
          © OpenStreetMap
        </a>
      </p>
    </Section>
  );
}
