import type { PlaceKind } from "./place.schema";

/** What OpenStreetMap says of a place, in the words of the dashboard. */

const KINDS: Record<string, PlaceKind> = {
  "place=city": "city",
  "place=town": "town",
  "place=village": "village",
  "place=hamlet": "hamlet",
  "place=isolated_dwelling": "hamlet",
  "natural=peak": "peak",
  "natural=volcano": "peak",
  "natural=saddle": "pass",
  "natural=water": "lake",
  "natural=spring": "spring",
  "natural=valley": "valley",
  "natural=gorge": "valley",
  "natural=ridge": "ridge",
  "natural=arete": "ridge",
  "waterway=waterfall": "waterfall",
  "tourism=alpine_hut": "hut",
  "tourism=wilderness_hut": "hut",
  "tourism=camp_site": "camp",
  "aeroway=aerodrome": "airport",
};

export const osmKind = (key: string, value: string): PlaceKind =>
  key === "mountain_pass" ? "pass" : (KINDS[`${key}=${value}`] ?? "place");

/** "node/87828616" → "OpenStreetMap node 87828616 (ODbL), consulté le 2026-12-22", as in the maps already made. */
export const osmSource = (id: string, day = new Date().toISOString().slice(0, 10)) =>
  `OpenStreetMap ${id.replace("/", " ")} (ODbL), consulté le ${day}`;

/** "Asni, Marrakech-Safi": two names are enough to recognise a village. */
export const toArea = (name: string, parts: readonly (string | undefined)[]) =>
  [...new Set(parts.filter((part) => part && part !== name))].slice(0, 2).join(", ");
