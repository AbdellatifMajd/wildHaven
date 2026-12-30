import { distanceKm, type LngLat } from "@/utils/geo";
import type { MapPlace, PlaceKind } from "./place.schema";

/** Comparison of the names of places, and order of the results. No server-only import. */

/** Around Imlil: the results near it come first when the map does not say better. */
export const HIGH_ATLAS: LngLat = [-7.95, 31.12];

/** "Tizi n’Ouanoums" → "tizi n ouanoums", "Aït" → "ait". */
export const plainName = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

/**
 * Amazigh names are written in many ways: "Armed" and "Aremd", "Tasghimout" and "Tassgimout".
 * What these ways have in common: the consonants, once each.
 */
const consonants = (word: string) =>
  word
    .replace(/ch/g, "s")
    .replace(/[aeiouwyh]/g, "")
    .replace(/(.)\1+/g, "$1");
/** Shorter ones are the same for too many names. */
const MIN_CONSONANTS = 3;

function soundsLike(name: string, query: string) {
  const [words, typed] = [name, query].map((text) => plainName(text).split(" ").map(consonants));
  return typed.some((word) => word.length >= MIN_CONSONANTS) && typed.every((start) => words.some((word) => word.startsWith(start)));
}

export const placeName = ({ name, translations }: Pick<MapPlace, "name" | "translations">, language: string) =>
  (language === "fr" || language === "es" ? translations?.[language] : undefined) || name;

const namesOf = ({ name, translations, aliases = [] }: MapPlace) =>
  [name, translations?.fr, translations?.es, ...aliases].filter((text) => text !== undefined);

/** 0: this very name; 1: it begins like it; 2: every word typed begins one of its words. */
function likeness(name: string, wanted: string) {
  const found = plainName(name);
  if (found === wanted) return 0;
  if (found.startsWith(wanted)) return 1;
  const words = found.split(" ");
  return wanted.split(" ").every((typed) => words.some((word) => word.startsWith(typed))) ? 2 : null;
}

const bestLikeness = (place: MapPlace, wanted: string) =>
  namesOf(place)
    .map((name) => likeness(name, wanted))
    .filter((value) => value !== null)
    .toSorted((a, b) => a - b)[0];

/** Whether the place still answers to what is typed. */
export const isLike = (place: MapPlace, query: string) => bestLikeness(place, plainName(query)) !== undefined;

/** The places called like `query`, however it is written; the nearest first among the same likeness. */
export function findByName(places: readonly MapPlace[], query: string, near = HIGH_ATLAS): MapPlace[] {
  const wanted = plainName(query);
  if (wanted.length < 2) return [];
  const found = places.flatMap((place) => {
    const level = bestLikeness(place, wanted);
    return level === undefined ? [] : [{ place, level }];
  });
  if (found.length > 0) {
    return found
      .toSorted((a, b) => a.level - b.level || distanceKm(near, a.place.position) - distanceKm(near, b.place.position))
      .map(({ place }) => place);
  }
  return places.filter((place) => namesOf(place).some((name) => soundsLike(name, query)));
}

const SIZES: readonly PlaceKind[] = ["city", "town", "village", "hamlet"];
const sizeOf = ({ kind }: MapPlace) => (SIZES.includes(kind) ? SIZES.indexOf(kind) : SIZES.length);
/** Places this close to each other are as near: the largest one comes first. */
const ZONE_KM = 5;

/**
 * Order of the results of a service. Photon puts another Imlil, 110 km away, before the one of
 * the Toubkal valley: the same name first, then the nearest, then the largest.
 */
export function rankPlaces(places: readonly MapPlace[], query: string, near: LngLat): MapPlace[] {
  const wanted = plainName(query);
  const level = (place: MapPlace) => bestLikeness(place, wanted) ?? 3;
  const zone = (place: MapPlace) => Math.round(distanceKm(near, place.position) / ZONE_KM);
  return places.toSorted((a, b) => level(a) - level(b) || zone(a) - zone(b) || sizeOf(a) - sizeOf(b));
}

/** Two results this close, with the same name, are the same place. */
const SAME_PLACE_KM = 1;

const isSamePlace = (a: MapPlace, b: MapPlace) =>
  a.id === b.id ||
  (distanceKm(a.position, b.position) < SAME_PLACE_KM &&
    namesOf(a).some((name) => namesOf(b).some((other) => plainName(name) === plainName(other))));

/** Lists of results put together, the first ones winning: a place appears once, with its region as soon as one of them gives it. */
export const mergePlaces = (...lists: readonly (readonly MapPlace[])[]): MapPlace[] =>
  lists.flat().reduce<MapPlace[]>((kept, place) => {
    const same = kept.findIndex((other) => isSamePlace(other, place));
    return same < 0 ? [...kept, place] : kept.with(same, { ...kept[same], area: kept[same].area || place.area });
  }, []);
