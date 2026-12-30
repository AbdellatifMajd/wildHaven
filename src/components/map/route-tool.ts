import type {
  FilterSpecification,
  GeoJSONSource,
  Map as MapLibreMap,
  MapLayerMouseEvent,
  MapLayerTouchEvent,
  MapMouseEvent,
  MapTouchEvent,
} from "maplibre-gl";
import { roundPoint, type LngLat } from "@/utils/geo";

/** The name starts with "routes": src/components/map/base-map.ts keeps these layers when the tiles arrive. */
const EDIT = "routes-edit";
/** What a mouse or a finger touches: larger than the points that are seen. */
export const ROUTE_POINTS = `${EDIT}-points`;

const toGeoJson = (route: readonly LngLat[]): GeoJSON.FeatureCollection => ({
  type: "FeatureCollection",
  features: [
    { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: [...route] } },
    ...route.map((point, index) => ({
      type: "Feature" as const,
      properties: { index },
      geometry: { type: "Point" as const, coordinates: point },
    })),
  ],
});

type LayerEvent = MapLayerMouseEvent | MapLayerTouchEvent;

/**
 * The route being edited: drag a point to move it, double-click (or right-click) to remove it.
 * Call it once the map is ready.
 */
export function createRouteTool(map: MapLibreMap, onChange: (route: LngLat[]) => void) {
  let route: LngLat[] = [];
  let index = -1;

  map.addSource(EDIT, { type: "geojson", data: toGeoJson([]) });
  map.addLayer({
    id: `${EDIT}-line`,
    type: "line",
    source: EDIT,
    paint: { "line-color": "#2563eb", "line-width": 3 },
  });
  const isPoint: FilterSpecification = ["==", ["geometry-type"], "Point"];
  map.addLayer({
    id: `${EDIT}-dots`,
    type: "circle",
    source: EDIT,
    filter: isPoint,
    paint: { "circle-radius": 5, "circle-color": "#fff", "circle-stroke-color": "#2563eb", "circle-stroke-width": 2 },
  });
  map.addLayer({ id: ROUTE_POINTS, type: "circle", source: EDIT, filter: isPoint, paint: { "circle-radius": 14, "circle-opacity": 0 } });

  const show = (next: readonly LngLat[]) => {
    route = [...next];
    map.getSource<GeoJSONSource>(EDIT)?.setData(toGeoJson(route));
  };

  const pointOf = (event: LayerEvent) => Number(event.features?.[0]?.properties.index ?? -1);

  const drag = (event: MapMouseEvent | MapTouchEvent) => {
    route[index] = roundPoint([event.lngLat.lng, event.lngLat.lat]);
    show(route);
  };
  const drop = () => {
    map.off("mousemove", drag);
    map.off("touchmove", drag);
    onChange(route);
  };
  const grab = (event: LayerEvent) => {
    // The point moves, not the map.
    event.preventDefault();
    index = pointOf(event);
    const isTouch = event.type === "touchstart";
    map.on(isTouch ? "touchmove" : "mousemove", drag);
    map.once(isTouch ? "touchend" : "mouseup", drop);
  };
  const remove = (event: MapLayerMouseEvent) => {
    event.preventDefault();
    if (route.length > 2) onChange(route.toSpliced(pointOf(event), 1));
  };

  map.on("mousedown", ROUTE_POINTS, grab);
  map.on("touchstart", ROUTE_POINTS, grab);
  map.on("dblclick", ROUTE_POINTS, remove);
  map.on("contextmenu", ROUTE_POINTS, remove);
  return { show };
}
