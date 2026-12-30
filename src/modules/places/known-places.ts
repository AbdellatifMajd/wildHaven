import type { LngLat } from "@/utils/geo";
import type { MapPlace, PlaceKind } from "./place.schema";

/**
 * Places of the trips, found and cross-checked in public data when the first maps were prepared
 * (import/maps, import/CARTES.md), with the spelling of the site. They are offered while a name is
 * typed, before any outside service; the guide still says "C'est bien ici" on the map.
 */
const CHECKED_ON = "2026-12-22";
const osm = (ref: string) => `OpenStreetMap ${ref} (ODbL), consulté le ${CHECKED_ON}`;

type Names = Pick<MapPlace, "name" | "translations" | "aliases">;
const place = (kind: PlaceKind, names: Names, position: LngLat, source: string): MapPlace => ({
  id: `known/${names.name}`,
  ...names,
  kind,
  area: "",
  position,
  source,
  origin: "prepared",
});

const village = (name: string, position: LngLat, ref: string, aliases?: readonly string[]) =>
  place("village", { name, aliases }, position, osm(ref));

/** The name of a pass, "Tizi n Tacht", already says that it is one: it is said again for the visitors. */
const pass = (name: string, position: LngLat, ref: string) =>
  place("pass", { name: `${name} pass`, translations: { fr: `Col de ${name}`, es: `Puerto de ${name}` }, aliases: [name] }, position, osm(ref));

export const KNOWN_PLACES: readonly MapPlace[] = [
  village("Amghrasse", [-8.18276, 31.21045], "node 2212183622"),
  village("Amsouzert", [-7.83254, 31.01563], "node 1076700530"),
  village("Aremd", [-7.91706, 31.12587], "node 3078936779", ["Armed", "Aroumd"]),
  village("Asni", [-7.98, 31.24964], "node 1544827304"),
  village("Imi Oughlad", [-7.95737, 31.2008], "node 6208702034", ["Imin Oughlad"]),
  village("Imin Tala", [-8.26737, 31.12967], "node 2441865736"),
  village("Imlil", [-7.92076, 31.13682], "node 87828616"),
  village("Marigha", [-8.03348, 31.18589], "node 5456943834"),
  village("Ouaneskra", [-7.85684, 31.15487], "node 2447889354"),
  village("Ouirgane", [-8.0789, 31.17573], "node 2212191257"),
  village("Tachbibte", [-8.20208, 31.26051], "node 11188805369"),
  village("Tacheddirt", [-7.84377, 31.15589], "node 2447889567"),
  village("Talat n Yakoub", [-8.18929, 30.99331], "relation 7125789", ["Talat n'Yacoub"]),
  village("Tassa Ouirgane", [-8.03661, 31.16453], "node 11190881371"),
  village("Tizi n Oussoul", [-8.27174, 31.08659], "node 11189130028", ["Tizi Oussoul"]),
  village("Tizi Oussem", [-7.9736, 31.11855], "node 11190881368"),
  village("Tnirte", [-8.31834, 31.10481], "node 2991316750"),
  pass("Tizi Mzik", [-7.95111, 31.12367], "node 1827523098"),
  pass("Tizi n Likemt", [-7.82704, 31.13092], "node 3097304970"),
  pass("Tizi n Ouagane", [-7.93715, 31.04175], "node 1074924833"),
  pass("Tizi n Ouanoums", [-7.9319, 31.05038], "node 4538327036"),
  pass("Tizi n Ououraine", [-7.81217, 31.06001], "node 3097302946"),
  pass("Tizi n Tacht", [-7.97296, 31.16982], "node 748370897"),
  pass("Tizi n Tamatert", [-7.88878, 31.14821], "node 748370015"),
  place(
    "peak",
    {
      name: "Summit of Toubkal",
      translations: { fr: "Sommet du Toubkal", es: "Cumbre del Toubkal" },
      aliases: ["Toubkal", "Jbel Toubkal"],
    },
    [-7.91494, 31.05983],
    osm("node 87828608"),
  ),
  place(
    "peak",
    {
      name: "Summit of Jbel Tasghimout",
      translations: { fr: "Sommet du Jbel Tasghimout", es: "Cumbre del Jbel Tasghimout" },
      aliases: ["Jbel Tasghimout", "Tasghimout", "Tassgimout"],
    },
    [-7.95401, 31.12711],
    `${osm("node 10951317132")} ; nommé « Tassgimout »`,
  ),
  place("peak", { name: "Ras" }, [-7.9458, 31.04154], osm("node 4747221420")),
  place("peak", { name: "Timesguida" }, [-7.94713, 31.03649], osm("node 1074922700")),
  place(
    "hut",
    {
      name: "Toubkal refuge",
      translations: { fr: "Refuge du Toubkal", es: "Refugio del Toubkal" },
      aliases: ["Neltner refuge", "Refuge Neltner"],
    },
    [-7.93789, 31.06373],
    osm("way 1190236696"),
  ),
  place("place", { name: "Azib Likemt" }, [-7.8126, 31.11187], osm("node 8255041701")),
  place("lake", { name: "Lake Ifni", translations: { fr: "Lac d'Ifni", es: "Lago Ifni" } }, [-7.88366, 31.03064], osm("way 37086646")),
  place(
    "waterfall",
    {
      name: "Tamsoult waterfalls",
      translations: { fr: "Cascades de Tamsoult", es: "Cascadas de Tamsoult" },
      aliases: ["Tamsoult", "Ighouliden"],
    },
    [-7.96717, 31.08715],
    `${osm("node 9294613722")} ; cascade nommée « Ighouliden », correspondance avec « Tamsoult » à confirmer par le guide`,
  ),
  place("monument", { name: "Sidi Chamharouch", aliases: ["Sidi Chamarouch"] }, [-7.91236, 31.09792], osm("node 748369069")),
  place(
    "monument",
    { name: "Tin Mal mosque", translations: { fr: "Mosquée de Tin Mal", es: "Mezquita de Tin Mal" }, aliases: ["Tinmel", "Tinmal"] },
    [-8.22834, 30.98485],
    `Wikidata Q12192954, propriété P625 (CC0), consulté le ${CHECKED_ON}`,
  ),
  place(
    "airport",
    { name: "Marrakech airport", translations: { fr: "Aéroport de Marrakech", es: "Aeropuerto de Marrakech" }, aliases: ["Marrakech Menara"] },
    [-8.03246, 31.60587],
    osm("way 126453866"),
  ),
];
