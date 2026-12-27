import type { MapRoute } from "@/components/map/base-map";
import { journeyPins, pinLabel, toJourney } from "@/components/site/journey/journey";
import type { MapStop } from "@/modules/experiences/map.schema";
import type { MapPin } from "./map-canvas";
import type { MapValues } from "./map-model";

type MapView = { pins: MapPin[]; routes: MapRoute[] };

/** Everything the admin works on. The route being edited is drawn by its own tool. */
export const editorView = (stops: readonly MapStop[], editedId: string | null): MapView => ({
  pins: stops.flatMap(({ id, name, position, verified }, index) =>
    position ? [{ id, label: String(index + 1), title: name, position, isVerified: verified }] : [],
  ),
  routes: stops.flatMap(({ id, leg }) =>
    leg?.route && id !== editedId ? [{ mode: leg.mode, points: leg.route, isDraft: !leg.verified }] : [],
  ),
});

/** What visitors would see if the map were public: same rules as the site (toJourney). */
export function visitorView(map: MapValues): MapView & { isComplete: boolean } {
  const journey = toJourney({ ...map, visible: true, status: "REVIEW" }, "en");
  const stops = journey?.stops ?? [];
  return {
    pins: journeyPins(stops).map((pin) => ({
      id: pin.stops[0].id,
      label: pinLabel(pin),
      title: pin.stops[0].name,
      position: pin.position,
      isVerified: true,
    })),
    routes: stops.flatMap(({ leg }) => (leg?.route ? [{ mode: leg.mode, points: leg.route }] : [])),
    isComplete: journey?.isComplete ?? false,
  };
}
