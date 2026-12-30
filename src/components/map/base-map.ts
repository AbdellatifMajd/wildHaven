import {
  FullscreenControl,
  Map as MapLibreMap,
  NavigationControl,
  setWorkerUrl,
  type GeoJSONSource,
  type LineLayerSpecification,
  type Marker,
  type RasterSourceSpecification,
  type StyleSpecification,
} from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { MAP_STYLE_URL } from "@/lib/map-style";
import { TRAVEL_MODES, type TravelMode } from "@/modules/experiences/map-kinds";
import { boundsOf, type LngLat } from "@/utils/geo";

/**
 * MapLibre map shared by the trip pages and the dashboard's map editor. Browser only:
 * import it from a component loaded on demand, the library is heavy.
 */

// Turbopack cannot follow the library's own worker path: give it the URL of the emitted file.
setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).href);

/**
 * Satellite view of the trip pages: Sentinel-2 cloudless 2016 by EOX, the edition under CC BY 4.0
 * (the later ones are not for commercial use). The names and roads of MAP_STYLE_URL go over it.
 */
const SATELLITE = "satellite";
const SATELLITE_SOURCE: RasterSourceSpecification = {
  type: "raster",
  tiles: ["https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg"],
  tileSize: 256,
  maxzoom: 14,
  attribution:
    '<a href="https://s2maps.eu" target="_blank" rel="noopener">Sentinel-2 cloudless</a> by <a href="https://eox.at" target="_blank" rel="noopener">EOX IT Services GmbH</a> (Contains modified Copernicus Sentinel data 2016 &amp; 2017)',
};
/** Also shown when the background is missing: the places and routes come from OpenStreetMap too. */
const DATA_CREDIT = '<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a>';

/** Our own sources and layers: their names all start with it. */
const ROUTES = "routes";
const CASING = `${ROUTES}-casing`;
const ROUTE_LINES: Record<TravelMode, LineLayerSpecification["paint"]> = {
  car: { "line-color": "#FF4D4D", "line-width": 5 },
  walk: { "line-color": "#1FA34A", "line-width": 5 },
  horse: { "line-color": "#F5A300", "line-width": 5, "line-dasharray": [0.8, 1.2] },
};
/** Routes still to be checked are pale (dashboard only). */
const OPACITY = { "line-opacity": ["case", ["get", "isDraft"], 0.4, 1] } as const satisfies LineLayerSpecification["paint"];

/** Plain background: the places and routes are readable on it before, or without, the tiles. */
const BLANK_STYLE: StyleSpecification = {
  version: 8,
  sources: {},
  layers: [{ id: "blank", type: "background", paint: { "background-color": "#F3F0E8" } }],
};

const SATELLITE_STYLE: StyleSpecification = {
  ...BLANK_STYLE,
  sources: { [SATELLITE]: SATELLITE_SOURCE },
  layers: [...BLANK_STYLE.layers, { id: SATELLITE, type: "raster", source: SATELLITE }],
};

/** Room around the places: the controls stand on the right, the credits at the bottom. */
const FIT = { padding: { top: 40, right: 66, bottom: 52, left: 40 }, maxZoom: 14 };

export type MapLabels = {
  title: string;
  zoomIn: string;
  zoomOut: string;
  enterFullscreen: string;
  exitFullscreen: string;
  attribution: string;
  ctrlScroll: string;
  cmdScroll: string;
  twoFingers: string;
};

export type MapRoute = { mode: TravelMode; points: readonly LngLat[]; isDraft?: boolean };

const toLocale = (labels: MapLabels) => ({
  "Map.Title": labels.title,
  "NavigationControl.ZoomIn": labels.zoomIn,
  "NavigationControl.ZoomOut": labels.zoomOut,
  "FullscreenControl.Enter": labels.enterFullscreen,
  "FullscreenControl.Exit": labels.exitFullscreen,
  "AttributionControl.ToggleAttribution": labels.attribution,
  "CooperativeGesturesHandler.WindowsHelpText": labels.ctrlScroll,
  "CooperativeGesturesHandler.MacHelpText": labels.cmdScroll,
  "CooperativeGesturesHandler.MobileHelpText": labels.twoFingers,
});

const toGeoJson = (routes: readonly MapRoute[]): GeoJSON.FeatureCollection => ({
  type: "FeatureCollection",
  features: routes.map(({ mode, points, isDraft = false }) => ({
    type: "Feature",
    properties: { mode, isDraft },
    geometry: { type: "LineString", coordinates: points.map((point) => [...point]) },
  })),
});

/** One line layer per way of travelling (the dash pattern differs too, not only the colour). */
function addRouteLayers(map: MapLibreMap) {
  const layout = { "line-cap": "round", "line-join": "round" } as const;
  map.addSource(ROUTES, { type: "geojson", data: toGeoJson([]) });
  map.addLayer({ id: CASING, type: "line", source: ROUTES, layout, paint: { "line-color": "#fff", "line-width": 8 } });
  for (const mode of TRAVEL_MODES) {
    map.addLayer({
      id: `${ROUTES}-${mode}`,
      type: "line",
      source: ROUTES,
      filter: ["==", ["get", "mode"], mode],
      layout: mode === "walk" ? layout : {},
      paint: { ...ROUTE_LINES[mode], ...OPACITY },
    });
  }
}

type Style = StyleSpecification;
type Layer = Style["layers"][number];

/** MapLibre refuses a layer whose icon is `undefined`: the key itself has to go. */
const withoutIcons = (layout: object) =>
  Object.fromEntries(Object.entries(layout).filter(([key]) => !key.startsWith("icon-")));

/** Names in white with a dark edge, readable on the satellite view; no icons. */
const toSatelliteName = (layer: Layer): Layer[] =>
  layer.type === "symbol" && layer.layout?.["text-field"]
    ? [
        {
          ...layer,
          layout: withoutIcons(layer.layout),
          paint: { "text-color": "#fff", "text-halo-color": "rgba(0,0,0,.75)", "text-halo-width": 1.4 },
        },
      ]
    : [];

/** The downloaded style between our background and our routes. Over the satellite view, only its names. */
function withRoutes(previous: Style | undefined, next: Style): Style {
  const own = previous?.layers ?? [];
  const isSatellite = SATELLITE in (previous?.sources ?? {});
  return {
    ...next,
    sources: { ...next.sources, ...previous?.sources },
    layers: [
      ...(isSatellite ? own.filter((layer) => !layer.id.startsWith(ROUTES)) : []),
      ...(isSatellite ? next.layers.flatMap(toSatelliteName) : next.layers),
      ...own.filter((layer) => layer.id.startsWith(ROUTES)),
    ],
  };
}

/**
 * Calls `onMissing` if the background fails before any of its tiles is shown. The satellite
 * view is a background without its names: only its own errors count.
 */
function watchBasemap(map: MapLibreMap, isSatellite: boolean, onMissing: () => void) {
  let hasTiles = false;
  map.on("sourcedata", (event) => {
    if (event.tile && !event.sourceId.startsWith(ROUTES)) hasTiles = true;
  });
  map.on("error", ({ error, ...event }) => {
    console.warn("Background map:", error?.message);
    const isBackground = !isSatellite || ("sourceId" in event && event.sourceId === SATELLITE);
    if (isBackground && !hasTiles) onMissing();
  });
}

type BaseMapOptions = {
  labels: MapLabels;
  points: readonly LngLat[];
  /** Full screen covers this element: the map with its messages. */
  frame: HTMLElement;
  /** Map editor: a plain map, where one finger and the wheel act on the map instead of scrolling the page. */
  isTool?: boolean;
  onBasemapMissing: () => void;
};

/** The credits are open at first, as their authors ask, then folded: on a phone they cover a third of the map. */
const CREDITS_SHOWN = 6000;

/** What the map does by itself when it is moved. */
const foldCredits = (map: MapLibreMap) =>
  map.getContainer().querySelector(".maplibregl-ctrl-attrib")?.classList.remove("maplibregl-compact-show");

/**
 * Creates the map on its own background, then downloads the names and roads over it. Throws when
 * the browser has no WebGL. `ready` resolves once routes can be drawn.
 */
export function createBaseMap(container: HTMLElement, options: BaseMapOptions) {
  const { labels, points, frame, isTool = false, onBasemapMissing } = options;
  const map = new MapLibreMap({
    container,
    style: isTool ? BLANK_STYLE : SATELLITE_STYLE,
    ...(points.length > 0
      ? { bounds: boundsOf(points), fitBoundsOptions: FIT }
      : { center: [-7.95, 31.12], zoom: 9 }),
    locale: toLocale(labels),
    // One finger scrolls the page, two move the map; the wheel zooms with Ctrl.
    cooperativeGestures: !isTool,
    doubleClickZoom: !isTool,
    pitchWithRotate: false,
    dragRotate: false,
    attributionControl: { compact: true, customAttribution: DATA_CREDIT },
  });
  map.touchZoomRotate.disableRotation();
  // At the bottom: on phones the site's header may slide over the top of the map.
  map.addControl(new NavigationControl({ showCompass: false }), "bottom-right");
  map.addControl(new FullscreenControl({ container: frame }), "bottom-right");
  watchBasemap(map, !isTool, onBasemapMissing);
  const credits = setTimeout(() => foldCredits(map), CREDITS_SHOWN);
  map.once("remove", () => clearTimeout(credits));

  const ready = new Promise<void>((resolve) => {
    map.once("load", () => {
      addRouteLayers(map);
      map.setStyle(MAP_STYLE_URL, { transformStyle: withRoutes });
      resolve();
    });
  });
  return { map, ready };
}

export function drawRoutes(map: MapLibreMap, routes: readonly MapRoute[]) {
  map.getSource<GeoJSONSource>(ROUTES)?.setData(toGeoJson(routes));
}

/** Shows every point (nothing to do without points). */
export function fitPoints(map: MapLibreMap, points: readonly LngLat[]) {
  if (points.length > 0) map.fitBounds(boundsOf(points), FIT);
}

/**
 * The Tab key stops at the pins in sight only: the browser would scroll the page to the place of
 * another one, beside the map. Returns what stops it.
 */
export function watchPins(map: MapLibreMap, markers: readonly Marker[]) {
  const { top, right, bottom, left } = FIT.padding;
  const update = () => {
    const { clientWidth, clientHeight } = map.getContainer();
    for (const marker of markers) {
      const { x, y } = map.project(marker.getLngLat());
      // One pixel more on each side: `fitPoints` puts the outermost pins on this very edge.
      const isInSight = x > left - 1 && x < clientWidth - right + 1 && y > top - 1 && y < clientHeight - bottom + 1;
      marker.getElement().tabIndex = isInSight ? 0 : -1;
    }
  };
  for (const marker of markers) {
    const pin = marker.getElement();
    // The open credits may cover it.
    pin.addEventListener("focus", () => pin.matches(":focus-visible") && foldCredits(map));
  }
  update();
  map.on("moveend", update);
  return () => {
    map.off("moveend", update);
  };
}
