import type { Locale } from "./config";
import { typeset } from "./typography";

/** Words of the travel guides, and of the texts written in the dashboard's editor. */

const en = {
  title: "Travel *guides*",
  lede: "Practical answers to help you prepare for a trek in the mountains of Morocco.",
  searchTitle: "Travel guides for your trek in Morocco",
  /** Table of contents of a long guide. */
  contents: "In this guide",
  writtenBy: "Written by",
  checkedBy: "Checked by",
  published: "Published on",
  updated: "Updated on",
  trips: "Related *treks and excursions*",
  /** Name of a table that scrolls in its own frame on a phone. */
  table: "Table",
};

const fr: typeof en = typeset<typeof en>({
  title: "Conseils *pour votre trek*",
  lede: "Des réponses pratiques pour préparer une randonnée dans les montagnes du Maroc.",
  searchTitle: "Conseils pour préparer un trek au Maroc",
  contents: "Sommaire",
  writtenBy: "Écrit par",
  checkedBy: "Relu par",
  published: "Publié le",
  updated: "Mis à jour le",
  trips: "Treks et excursions *à découvrir*",
  table: "Tableau",
});

const es: typeof en = {
  title: "Consejos *para tu ruta*",
  lede: "Respuestas prácticas para preparar una ruta por las montañas de Marruecos.",
  searchTitle: "Consejos para preparar un trekking en Marruecos",
  contents: "Contenido",
  writtenBy: "Escrito por",
  checkedBy: "Revisado por",
  published: "Publicado el",
  updated: "Actualizado el",
  trips: "Rutas y excursiones *relacionadas*",
  table: "Tabla",
};

const GUIDES: Record<Locale, typeof en> = { en, fr, es };

export const guideWords = (locale: Locale) => GUIDES[locale];
