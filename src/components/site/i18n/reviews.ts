import type { ReviewOrigin } from "@prisma/client";
import type { Locale } from "./config";
import { typeset } from "./typography";

/** Words of the reviews. */

const en = {
  rating: (n: number) => `${n} out of 5`,
  title: "Reviews *from our travellers*",
  lede: "Every review is shown as it was written, and says where it comes from.",
  searchTitle: "Reviews of our treks in the High Atlas, Morocco",
  searchDescription:
    "What travellers say about their treks and excursions with Wild Haven in the High Atlas. Each review says where it comes from.",
  /** Where a review comes from, under it. `UNKNOWN`: published before the personal links existed. */
  origin: {
    INVITE: "Written by the traveller, through a personal link sent after the trip",
    TEAM: "Given to the team, who copied it here",
    UNKNOWN: "Older review: its source was not recorded",
  } satisfies Record<ReviewOrigin | "UNKNOWN", string>,
  photoAlt: (author: string, n: number, total: number) => (total > 1 ? `Photo ${n} of ${total} by ${author}` : `Photo by ${author}`),
  photosOf: (author: string) => `Photos by ${author}`,
  /** Under the first sentences of a long review. */
  whole: "Read the whole review",
  elsewhere: "Reviews *on other sites*",
  elsewhereText: "You can also read reviews, or leave one, on our official pages.",
};

const fr: typeof en = typeset<typeof en>({
  rating: (n) => `${n} sur 5`,
  title: "Les avis *de nos voyageurs*",
  lede: "Chaque avis est publié tel qu'il a été écrit, avec sa provenance.",
  searchTitle: "Avis sur nos treks et excursions, Haut Atlas",
  searchDescription:
    "Ce que les voyageurs disent de leurs treks et excursions avec Wild Haven dans le Haut Atlas. La provenance de chaque avis est indiquée.",
  origin: {
    INVITE: "Écrit par le voyageur, avec le lien personnel reçu après son séjour",
    TEAM: "Remis à l'équipe, qui l'a recopié ici",
    UNKNOWN: "Avis plus ancien, dont la provenance n'a pas été notée",
  },
  photoAlt: (author, n, total) => (total > 1 ? `Photo ${n} sur ${total}, envoyée par ${author}` : `Photo envoyée par ${author}`),
  photosOf: (author) => `Photos envoyées par ${author}`,
  whole: "Lire l'avis en entier",
  elsewhere: "Avis laissés *sur d'autres sites*",
  elsewhereText: "Vous pouvez aussi lire des avis, ou en laisser un, sur nos pages officielles.",
});

const es: typeof en = {
  rating: (n) => `${n} de 5`,
  title: "Opiniones *de nuestros viajeros*",
  lede: "Publicamos cada opinión tal como se escribió e indicamos de dónde viene.",
  searchTitle: "Opiniones sobre nuestras rutas en el Alto Atlas",
  searchDescription:
    "Lo que los viajeros cuentan de sus rutas y excursiones con Wild Haven en el Alto Atlas. Indicamos de dónde viene cada opinión.",
  origin: {
    INVITE: "Escrita por el viajero, con el enlace personal que recibió después del viaje",
    TEAM: "Entregada al equipo, que la copió aquí",
    UNKNOWN: "Opinión más antigua, cuyo origen no se anotó",
  },
  photoAlt: (author, n, total) => (total > 1 ? `Foto ${n} de ${total}, enviada por ${author}` : `Foto enviada por ${author}`),
  photosOf: (author) => `Fotos enviadas por ${author}`,
  whole: "Leer la opinión completa",
  elsewhere: "Opiniones *en otros sitios*",
  elsewhereText: "También puedes leer opiniones, o dejar la tuya, en nuestras páginas oficiales.",
};

const REVIEWS: Record<Locale, typeof en> = { en, fr, es };

export const reviewWords = (locale: Locale) => REVIEWS[locale];
