import type { Locale } from "./config";
import { typeset } from "./typography";

/** Words of the destinations. */

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

const en = {
  title: "Where *we walk*",
  lede: "The places our treks and excursions go to: what you see there, and which trip to choose.",
  searchTitle: "Where we walk in Morocco: our destinations",
  /** `names`: the destinations published today. */
  searchDescription: (names: string) => `${names}: the places our treks and excursions go to in Morocco, and what you see there.`,
  /** What goes to a destination: "3 treks · 1 excursion". */
  treks: (n: number) => plural(n, "trek", "treks"),
  excursions: (n: number) => plural(n, "excursion", "excursions"),
  /** Above the trips of a destination: "Ouirgane: treks and excursions". */
  trips: {
    treks: (name: string) => `${name}: *our treks*`,
    excursions: (name: string) => `${name}: *our excursions*`,
    both: (name: string) => `${name}: *treks and excursions*`,
  },
  mapTitle: (name: string) => `Map of ${name}`,
  googleMaps: "Open in Google Maps",
  noMap: "The map cannot be shown on this device.",
};

const fr: typeof en = typeset<typeof en>({
  title: "Nos *destinations*",
  lede: "Les lieux où passent nos treks et nos excursions : ce que l'on y voit, et comment les découvrir avec nous.",
  searchTitle: "Nos destinations de randonnée au Maroc",
  searchDescription: (names) => `${names} : les lieux où passent nos treks et nos excursions au Maroc, et ce que l'on y voit.`,
  treks: (n) => plural(n, "trek", "treks"),
  excursions: (n) => plural(n, "excursion", "excursions"),
  trips: {
    treks: (name) => `${name} : *nos treks*`,
    excursions: (name) => `${name} : *nos excursions*`,
    both: (name) => `${name} : *treks et excursions*`,
  },
  mapTitle: (name) => `Carte : ${name}`,
  googleMaps: "Voir dans Google Maps",
  noMap: "La carte ne peut pas s'afficher sur cet appareil.",
});

const es: typeof en = {
  title: "Nuestros *destinos*",
  lede: "Los lugares por los que pasan nuestros treks y excursiones: qué se ve allí y cómo recorrerlos con nosotros.",
  searchTitle: "Nuestros destinos de senderismo en Marruecos",
  searchDescription: (names) => `${names}: los lugares de Marruecos por los que pasan nuestros treks y excursiones, y qué se ve allí.`,
  treks: (n) => plural(n, "trek", "treks"),
  excursions: (n) => plural(n, "excursión", "excursiones"),
  trips: {
    treks: (name) => `${name}: *nuestros treks*`,
    excursions: (name) => `${name}: *nuestras excursiones*`,
    both: (name) => `${name}: *treks y excursiones*`,
  },
  mapTitle: (name) => `Mapa: ${name}`,
  googleMaps: "Ver en Google Maps",
  noMap: "El mapa no se puede mostrar en este dispositivo.",
};

const PLACES: Record<Locale, typeof en> = { en, fr, es };

export const placeWords = (locale: Locale) => PLACES[locale];
