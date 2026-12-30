import { fold } from "../readable";
import type { Span } from "./span";

/**
 * Names that a text brings in: places, people, companies. A name is a word with a capital in the
 * middle of a sentence. At the start of a sentence and in an English title any word has one: only
 * the places listed here are recognised there.
 */

const words = (text: string) => text.split(/\s+/).filter(Boolean);

/** What many places share, or what is said with other words by ./claims.ts: alone, these name nothing. Folded. */
const COMMON = new Set(
  words(`
    wild haven atlas high middle anti haut moyen alto medio morocco maroc marruecos
    mount mountain mountains mont monts montagne montagnes monte montes montana montanas jbel jebel djebel adrar ighil
    lake lac lago valley valleys vallee vallees valle valles pass passes col cols puerto puertos tizi peak summit sommet pic pico cumbre
    river oued wadi rio assif plateau plain plaine meseta llanura gorge gorges garganta gargantas canyon canon
    waterfall waterfalls falls cascade cascades cascada cascadas spring source fuente forest foret bosque desert desierto oasis
    coast cote costa ocean oceano sea mer mar park parc parque national nacional natural naturel reserve reserva garden gardens jardin jardins jardines
    refuge refugio hut lodge gite hotel riad dar kasbah casbah ksar ksour medina souk souks zoco mosque mosquee mezquita shrine sanctuaire santuario
    village villages pueblo pueblos douar azib azibs town city ville ciudad region province provincia road route trail camp camping
    ait beni ouled sidi lalla moulay saint sainte san santa ras imi imin old new vieux vieille nouveau nueva nuevo grand grande gran great petit petite
    north south east west northern southern eastern western central nord sud est ouest norte sur este oeste upper lower
    airport aeroport aeropuerto unesco berber berbers berbere berberes bereber bereberes amazigh amazighs amazighe
    january february march april may june july august september october november december
    day days jour jours dia dias stage stages step steps etape etapes etapa etapas
    english french spanish arabic
  `),
);

/** The same name in the three languages, or in two spellings. Folded, one line per name. */
const SAME = [
  "marrakech marrakesh", "fes fez", "tanger tangier", "meknes mequinez", "chefchaouen chaouen chauen", "aremd aroumd armed",
  "tasghimout tassgimout", "todgha todra toudgha", "bougmez bouguemez", "saghro sarhro", "siroua sirwa",
  "moroccan moroccans marocain marocaine marocains marocaines marroqui marroquies",
  "atlantic atlantique atlantico", "mediterranean mediterranee mediterraneo", "sahara saharan saharien sahariano",
  "africa afrique african africain africaine africano africana", "europe europa european europeen europeens europeo europeos",
  "france francia", "spain espagne espana", "england angleterre inglaterra", "germany allemagne alemania", "london londres",
  "arab arabs arabe arabes", "muslim muslims musulman musulmans musulmanes", "jewish juif juive judio judia",
  "roman romans romain romaine romano romana", "andalusian andalou andalouse andaluz andaluza",
  "monday mondays lundi lundis lunes", "tuesday tuesdays mardi mardis martes", "wednesday wednesdays mercredi mercredis miercoles",
  "thursday thursdays jeudi jeudis jueves", "friday fridays vendredi vendredis viernes", "saturday saturdays samedi samedis sabado sabados",
  "sunday sundays dimanche dimanches domingo domingos",
  "christmas noel navidad", "easter paques pascua", "ramadan ramadhan",
].map((line) => line.split(" "));
const FIRST_NAME = new Map(SAME.flatMap(([first, ...others]) => others.map((other) => [other, first] as const)));

/** Places that a model knows and may bring in. The trips of the site first, then the rest of Morocco. Folded. */
const PLACES = words(`
  aguerda amghrasse amsouzert aremd aroumd asni assaka azzaden chamharouch ifni ighouliden imlil izagzaoun likemt marigha neltner
  ouagane ouaneskra ouanoums oughlad ouirgane ououraine oussem oussoul semghort tachbibte tacheddirt tamatert tamsoult tasghimout
  tighfist timesguida tinmel tizgui tnirte toubkal tougdalt yakoub
  agadir agafay agoundis akchour aksoual amizmiz angour anrhemer asilah azilal azrou benhaddou bougmez bouguemez casablanca chebbi
  chefchaouen chigaga dades dakhla demnate draa erfoud errachidia essaouira fes fez goulmima hoceima ifrane ijoukak imilchil imsouane
  jadida kelaa khenifra larache lepiney marrakech marrakesh meknes merzouga mgoun mhamid midelt mirleft nfis oualidia ouarzazate
  oukaimeden ourika ouzoud rabat rissani saghro siroua skoura tafraout taghazout tahannaout takerkoust talassemtane taliouine tamegroute
  tanger tangier taroudant tazaghart telouet tetouan tichka tighdouine tinghir tinerhir tiznit todgha todra volubilis yagour zagora zguid
`);

/** How a name sounds: "Toubkal" and "Tubkal", "Ouarzazate" and "Uarzazat", "Tichka" and "Tishka" are the same. */
const sound = (name: string) =>
  name
    .replace(/ou|w/g, "u")
    .replace(/[cs]h/g, "s")
    .replace(/[cq]/g, "k")
    .replace(/y/g, "i")
    .replace(/(.)\1+/g, "$1")
    .replace(/e$/, "");

const identity = (folded: string) => sound(FIRST_NAME.get(folded) ?? folded);
const PLACE_NAMES = new Set(PLACES.map(identity));

type Word = Span & { text: string; folded: string; isCapital: boolean };

const wordsOf = (text: string): Word[] =>
  Array.from(text.matchAll(/\p{L}+/gu), ({ 0: word, index }) => ({
    text: word,
    folded: fold(word),
    start: index,
    end: index + word.length,
    isCapital: /^\p{Lu}/u.test(word),
  }));

/** The names that a text contains, to be compared with those of another one. */
export const namesIn = (text: string) => new Set(wordsOf(text).map(({ folded }) => identity(folded)));

/** What comes before the first word of a sentence, an item or a cell; quotes and brackets do not count. */
const SENTENCE_START = /(?:^|[.!?…:;|•*–—]|\d[.)])[\s"“”«»'’(\[¿¡]*$/;
const SMALL_WORDS = new Set(words("a an the and or of to in on at by for from with into through between near over under via up down your our"));

/** "Three Days to the Summit": its capitals say nothing. */
function isTitleCase(line: string, all: readonly Word[]) {
  const counted = all.slice(1).filter(({ folded, start }) => !SMALL_WORDS.has(folded) && line[start - 1] !== "-");
  return counted.length > 0 && counted.filter(({ isCapital }) => isCapital).length >= counted.length * 0.8;
}
const isShouted = (line: string) => line.length > 3 && line === line.toUpperCase();

/** What joins the words of one name: "Tizi n'Tichka", "Bin el Ouidane", "Val d'Isère". */
const INSIDE_NAME = /^[ '’-]+(?:(?:n|el|al|la|le|les|los|las|du|de|des|d|of|the)[ '’-]+)*$/i;

/** The names of a text that are not in `known`. Titles in capitals only exist in English. */
export function newNames(text: string, isEnglish: boolean, known: ReadonlySet<string>): Span[] {
  const found: Span[] = [];
  let lineStart = 0;
  for (const line of text.split("\n")) {
    const all = wordsOf(line);
    const isTitle = isShouted(line) || (isEnglish && isTitleCase(line, all));
    const isNew = ({ folded, isCapital, start }: Word) => {
      if (!isCapital || folded.length < 3 || COMMON.has(folded) || known.has(identity(folded))) return false;
      return PLACE_NAMES.has(identity(folded)) || (!isTitle && !SENTENCE_START.test(line.slice(0, start)));
    };
    for (const span of wholeNames(line, all, isNew)) found.push({ start: lineStart + span.start, end: lineStart + span.end });
    lineStart += line.length + 1;
  }
  return found;
}

/** The first letter of "M'Goun", "N'Fis". */
const PREFIX = /^[mn]$/;

/** Each new word with the words of its name around it: "Kasbah Telouet", not "Telouet". */
function wholeNames(line: string, all: readonly Word[], isNew: (word: Word) => boolean): Span[] {
  const names: (Span & { hasNew: boolean })[] = [];
  for (const word of all) {
    if (!word.isCapital) continue;
    const hasNew = isNew(word);
    if (!hasNew && !COMMON.has(word.folded) && !PREFIX.test(word.folded)) continue;
    const last = names.at(-1);
    if (last && INSIDE_NAME.test(line.slice(last.end, word.start))) {
      last.end = word.end;
      last.hasNew ||= hasNew;
    } else {
      names.push({ start: word.start, end: word.end, hasNew });
    }
  }
  return names.filter(({ hasNew }) => hasNew).map(({ start, end }) => ({ start, end }));
}
