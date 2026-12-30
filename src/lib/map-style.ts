/**
 * Background map: OpenStreetMap vector tiles served by OpenFreeMap (free, no key, no quota,
 * no guarantee either). NEXT_PUBLIC_MAP_STYLE_URL switches to any other MapLibre style.
 */
export const MAP_STYLE_URL = process.env.NEXT_PUBLIC_MAP_STYLE_URL || "https://tiles.openfreemap.org/styles/liberty";
