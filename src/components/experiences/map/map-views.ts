import type { MapRoute } from "@/components/map/base-map";
import type { MapPin } from "@/components/map/map-canvas";
import { isDrawable, journeyPins, toJourney } from "@/components/site/journey/journey";
import { trackOf } from "@/components/site/journey/track";
import type { MapStop } from "@/modules/experiences/map.schema";
import type { ContentLocale } from "@/modules/shared/content.schema";
import type { MapValues } from "./map-model";
import { stopName } from "./stops";

type NumberedStop = { stop: MapStop; number: number };

/** The places that share a point of the map: the trip goes there twice, or more. */
function groupByPoint(stops: readonly MapStop[]) {
  const groups = new Map<string, NumberedStop[]>();
  stops.forEach((stop, index) => {
    const point = stop.position?.join();
    if (point) groups.set(point, [...(groups.get(point) ?? []), { stop, number: index + 1 }]);
  });
  return [...groups.values()];
}

/** "1 · 5. Imlil", or "1. Imlil · 5. Gîte" when the names differ. */
function titleOf(group: readonly NumberedStop[], locale: ContentLocale) {
  const names = group.map(({ stop }) => stopName(stop, locale));
  const isSame = names.every((name) => name === names[0]);
  return isSame
    ? `${group.map(({ number }) => number).join(" · ")}. ${names[0]}`
    : group.map(({ number }, index) => `${number}. ${names[index]}`).join(" · ");
}

/** Every place of the itinerary, confirmed or not: one pin by point. */
export const editorPins = (stops: readonly MapStop[], locale: ContentLocale, selectedId?: string): MapPin[] =>
  groupByPoint(stops).flatMap((group) => {
    const { stop } = group.find((item) => item.stop.id === selectedId) ?? group[0];
    if (!stop.position) return [];
    return {
      id: stop.id,
      label: group.map(({ number }) => number).join(" · "),
      title: titleOf(group, locale),
      position: stop.position,
      isVerified: group.every((item) => item.stop.verified),
      isStart: stops.length > 1 && group.some(({ number }) => number === 1),
      isEnd: stops.length > 1 && group.some(({ number }) => number === stops.length),
    };
  });

/** The place that a click on the pin of `id` selects: the next one, when the pin has several. */
export function stopAtPin(stops: readonly MapStop[], id: string, selectedId?: string) {
  const group = groupByPoint(stops).find((items) => items.some(({ stop }) => stop.id === id)) ?? [];
  const selected = group.findIndex(({ stop }) => stop.id === selectedId);
  return group[(selected + 1) % group.length]?.stop.id ?? id;
}

/** The same line as on the site, from the start to the finish, with the paths to be confirmed: those are pale. */
export const editorRoutes = (stops: readonly MapStop[]): MapRoute[] =>
  trackOf(stops.map(({ position, leg }) => ({ position, leg: leg && { mode: leg.mode, route: leg.route, isDraft: !leg.verified } })));

/** What the visitors would see on the map if it were shown: same rules as the site (`toJourney`, `TripMap`). */
export function visitorView(map: MapValues) {
  const stops = toJourney({ ...map, visible: true, status: "REVIEW" }, "en")?.stops ?? [];
  if (!isDrawable(stops)) return { places: 0, ways: 0 };
  return { places: journeyPins(stops).length, ways: stops.filter(({ leg }) => leg?.route).length };
}
