import { CONTENT_LOCALES, type ContentLocale } from "@/modules/shared/content.schema";
import { spansOf, type Span } from "./span";

/**
 * What a text may only say when the owner said it: services, safety, difficulty, certificates,
 * seasons, opinions… One line per claim: a suggestion may use the words of a line only if the
 * texts and facts sent use words of the same line. A false alarm costs one tick to the owner, an
 * invented service costs a traveller: when in doubt, the word is in the table.
 *
 * The words are folded (no capital, no accent). `*` is any ending, a space is also a hyphen.
 */

type Words = Record<ContentLocale, string>;
/** `also`: words that prove the claim without being one: "drive to Imlil" for a transfer. */
type Claim = Words & { also?: Partial<Words> };

const SKILLS_AND_TITLES: Claim[] = [
  {
    en: "certif*|qualified|licen[cs]ed|accredited|registered|graduate*",
    fr: "certifi*|diplome*|brevete*|qualifie*|agree(?:e|s|es)?|licencie*|habilite*",
    es: "certific*|titulad*|diplomad*|cualificad*|acreditad*|homologad*|habilitad*",
  },
  { en: "official*|approved|authori[sz]ed", fr: "officiel*|approuve*|autorise*", es: "oficial*|aprobad*|autorizad*" },
  {
    en: "experienced|expert*|professional*|seasoned",
    fr: "experimente*|expert*|professionnel*|chevronne*|aguerri*",
    es: "experimentad*|expert*|profesional*|con experiencia",
  },
  {
    en: "award*|prize*|voted|ranked|recommended by",
    fr: "prime(?:e|s|es)?|recompense*|elue?s?|recommandee?s? par",
    es: "premi*|galardon*|votad*|recomendad* por",
  },
  { en: "unesco|world heritage", fr: "unesco|patrimoine mondial", es: "unesco|patrimonio (?:mundial|de la humanidad)" },
  {
    en: "national park*|(?:nature|natural|biosphere) reserve*",
    fr: "parcs? nation*|reserves? (?:naturelle*|de biosphere)",
    es: "parques? nacional*|reservas? (?:natural*|de la biosfera)",
  },
  {
    en: "eco|eco friendly|ecolog*|ecotour*|sustainab*|responsib*|ethical*|fair trade|carbon|organic",
    fr: "eco|ecolog*|ecotour*|ecoresponsab*|durable*|responsab*|ethique*|equitable*|carbone|bio|biologique*",
    es: "eco|ecolog*|ecotur*|sostenib*|responsab*|etic*|comercio justo|carbono|organic*",
  },
];

const SAFETY: Claim[] = [
  { en: "insur*", fr: "assurances?|rapatri*", es: "seguros?" },
  {
    en: "safe|safely|safer|safest|safety|secure*|security",
    fr: "securi*|en toute securite",
    es: "segur(?:a|as|idad|amente)",
  },
  { en: "danger*|risk*|hazard*", fr: "danger*|risque*|peril*", es: "peligro*|riesgo*|arriesgad*" },
  { en: "guarante*|promis*|ensure*", fr: "garanti*|promesse*|promet*|promis*", es: "garanti*|prome*|asegur*" },
  { en: "rescue*|evacuat*|emergenc*", fr: "sauvetage*|secours|evacuat*|evacue*|urgence*", es: "rescat*|evacua*|emergencia*" },
  {
    en: "first aid|medic*|doctor*|nurse*|oxygen|altitude sickness",
    fr: "premiers secours|secouris*|medic*|medecin*|infirmi*|oxygene|mal (?:aigu )?des montagnes|mal d[e'] ?(?:l')?altitude|pharmacie*",
    es: "primeros auxilios|socorris*|medic*|enfermer*|oxigeno|mal de (?:altura|montana)|botiquin*",
  },
  {
    en: "helmet*|crampon*|ice axe*|rope*|harness*|(?:walking|trekking|hiking) poles?",
    fr: "casque*|crampon*|piolet*|cordes?|encorde*|baudrier*|batons?",
    es: "cascos?(?! (?:antiguo|historico|viejo|urbano))|crampon*|piolet*|cuerdas?|arnes*|bastones",
  },
];

const PRICES: Claim[] = [
  {
    en: "free(?! (?:time|day|days|afternoon|morning|evening|to))|complimentary|at no (?:extra )?(?:cost|charge)",
    fr: "gratuit*|offerte?s?|sans (?:supplement|frais)",
    es: "gratis|gratuit*|sin (?:coste|cargo|suplemento)",
  },
  {
    en: "pric*|discount*|refund*|deposit*|cheap*|affordable|low cost|supplements?|surcharge*|pay|paid|payment*",
    fr: "prix|tarif*|reductions?|remises?(?! en)|rembours*|acompte*|abordable*|bon marche|supplements?|paiement*|payer|payante?s?",
    es: "precio*|tarifa*|descuento*|reembols*|deposito*|anticipos?|barat*|asequible*|suplementos?|pagos?|pagar",
  },
];

const SERVICES: Claim[] = [
  { en: "breakfast*", fr: "petits? dejeuners?", es: "desayun*" },
  {
    en: "lunch*|picnic*",
    fr: "(?<!petit )(?<!petits )dejeuners?|pique niqu*|repas de midi",
    es: "almuerz*|picnic*|comidas? de mediodia",
    also: { es: "comidas?" },
  },
  { en: "dinner*|supper*|evening meals?", fr: "diners?|soupers?|repas du soir", es: "cenas?|cenar" },
  {
    en: "meals?|full board|half board",
    fr: "repas|pension complete|demi pension",
    es: "comidas?|pension completa|media pension",
    also: {
      en: "breakfast*|lunch*|dinner*|picnic*|food",
      fr: "(?:petits? )?dejeuners?|diners?|pique niqu*|nourriture|vivres",
      es: "desayun*|almuerz*|cenas?|picnic*|alimentos|viveres",
    },
  },
  { en: "teas?", fr: "thes?", es: "te(?= (?:a la|con|de|verde|moruno|caliente)[^a-z])|tes" },
  { en: "hotel*|riads?", fr: "hotel*|riads?", es: "hotel*|riads?" },
  {
    en: "guest ?houses?|homestay*|gites?|lodges?",
    fr: "gites?|maisons? d'hotes?|chez l'habitant|auberges?|lodges?",
    es: "albergue*|casas? (?:de huespedes|rural*)|hostal*|gites?|lodges?|alojamientos? rural*",
    also: { en: "houses?|homes?|cottage*|famil*", fr: "maisons?|famil*", es: "casas?|alojamiento*|famil*" },
  },
  { en: "refuge*|huts?", fr: "refuge*", es: "refugio*" },
  {
    en: "camps?|camping|campsite*|campfire*|tents?|bivouac*",
    fr: "camps?|camping*|campement*|tentes?|bivoua*|feux? de camp",
    es: "campament*|acampa*|camping*|tiendas?|vivac*|vivaque*|hoguera*",
  },
  {
    en: "transfer*|pick ?up*|picked up|drop ?off*|shuttle*|driver*",
    fr: "transfer*|prise en charge|navette*|venons vous chercher|chauffeur*",
    es: "traslad*|recogid*|recogemos|transfer*|lanzadera*|conductor*|chofer*",
    also: { en: "driv*|car|collect*", fr: "voiture*|trajets?|route|conduit*", es: "coches?|trayecto*|carretera" },
  },
  { en: "airport*", fr: "aeroport*", es: "aeropuerto*" },
  { en: "guide|guides|guided", fr: "guides?|guidee?s?|accompagnat*", es: "guias?|guiad*|acompanante*" },
  { en: "mules?|muleteer*|donkey*", fr: "mules?|mulets?|muletier*|anes?", es: "mul[ao]s?|muler*|arriero*|burros?" },
  { en: "porter*", fr: "porteurs?", es: "porteador*" },
  { en: "cooks?|chefs?", fr: "cuisinier*|chefs?", es: "cociner*|chefs?" },
  {
    en: "(?:english|french|spanish|arabic|german|italian) speaking|speaks? (?:good )?(?:english|french|spanish|arabic|german|italian)|bilingual|multilingual",
    fr: "(?:franco|anglo|hispano|germano|italo|arabo)phones?|parl(?:e|ent|ant) (?:francais|anglais|espagnol|arabe|allemand|italien)|bilingue*|multilingue*",
    es: "habl* (?:bien )?(?:ingles*|espanol*|frances*|arabe|aleman*|italian*|hispana)|hispanohablante*|bilingue*|multilingue*",
  },
  { en: "wi ?fi|internet", fr: "wi ?fi|internet", es: "wi ?fi|internet" },
  { en: "electricity|sockets?|charg(?:e|ing) your", fr: "electri*|prises? de courant|recharger", es: "electri*|enchufe*|cargar (?:el|los|tu)" },
  { en: "shower*|hot water|bathroom*", fr: "douche*|eau chaude|salles? de bains?", es: "duchas?|agua caliente|cuartos? de bano" },
  {
    en: "(?:swimming )?pools?|swim*",
    fr: "piscine*|baignade*|se baigner|baignez",
    es: "piscina*|banarse|banarte|banaros",
    also: { es: "banos?|nadar" },
  },
  { en: "hammam*|spas?|massage*|sauna*", fr: "hammam*|spas?|massage*|sauna*", es: "hammam*|hamam*|spas?|masaje*|sauna*" },
  { en: "yoga|meditat*", fr: "yoga|meditat*", es: "yoga|medita*" },
  {
    en: "4 ?[x×] ?4s?|minibus*|minivan*|off road|air condition*",
    fr: "4 ?[x×] ?4|minibus|monospace*|tout terrain|climatis*",
    es: "4 ?[x×] ?4|minibus*|microbus*|monovolumen|todoterreno*|climatizad*|aire acondicionado",
  },
  {
    en: "sleeping bags?|mattress*|blanket*|sheets?",
    fr: "sacs? de couchage|matelas|couvertures?|draps?",
    es: "sacos? de dormir|colchon*|mantas?|sabanas?",
  },
  { en: "private*|exclusive*", fr: "prive(?:e|s|es)?|privati*|exclusi*", es: "privad*|exclusiv*" },
  { en: "small groups?|small parties", fr: "petits? groupes?|petit comite", es: "grupos? (?:pequen*|reducid*)|pequenos? grupos?" },
  {
    en: "tailor made|bespoke|custom made|customi[sz]*|personali[sz]*|flexib*",
    fr: "sur mesure|personnalis*|flexib*|a la carte",
    es: "a medida(?! que)|personaliza*|flexib*|a la carta",
  },
];

const DIFFICULTY: Claim[] = [
  {
    en: "easy|easier|easiest|easily|accessible|effortless*",
    fr: "facile*|(?<!l')aisee?s?|accessible*|sans difficulte",
    es: "facil*|sencill*|accesible*|sin dificultad",
    also: { en: "gentl*|simple", fr: "simple*|douce?s?|doux", es: "suave*|simple*" },
  },
  {
    en: "difficult*|hard|harder|hardest|demanding|challeng*|strenuous|tough*|tiring|exposed",
    fr: "difficil*|difficultes?|exigeant*|eprouvant*|durs?|sporti*|soutenue?s?|ardue?s?|fatigant*|exposee?s?",
    es: "dificil*|dificultad*|exigente*|duros?|cansad*|agotador*|expuest*",
  },
  {
    en: "moderate*|medium|intermediate",
    fr: "moderee?s?|moyen(?:ne|nes|s)?(?! (?:atlas|age|de)[^a-z])|intermediaire*",
    es: "moderad*|nivel medio|dificultad media|intermedi*",
  },
  { en: "steep*", fr: "raide*|abrupt*|escarpe*|pentu*", es: "empinad*|escarpad*|abrupt*" },
  { en: "technical*", fr: "techni*", es: "tecnic*" },
  {
    en: "beginner*|first timer*|no (?:previous |prior )?experience|(?:all|any|every) levels?|everyone|anyone|for all",
    fr: "debutant*|novice*|(?:sans|aucune) experience|tous (?:les )?niveaux|(?:pour|a la portee de|ouverte?s? a) tous|tout le monde",
    es: "principiante*|sin experiencia|(?:todos los|cualquier) nivel*|(?:para|al alcance de) todos|todo el mundo",
  },
  {
    en: "family|families|child|children|kids?|teen*",
    fr: "famil*|enfants?|ados?|adolescent*",
    es: "famili*|nin[oa]s?|adolescente*",
    also: { en: "homestay*", fr: "chez l'habitant", es: "casas? de huespedes" },
  },
  {
    en: "wheelchair*|disab*|reduced mobility|seniors?",
    fr: "fauteuils? roulants?|handicap*|mobilite reduite|seniors?",
    es: "sillas? de ruedas|discapaci*|movilidad reducida|personas mayores",
  },
  {
    en: "fitness|fit|fitter|physical*|stamina|in (?:good )?shape|train(?:ed|ing)",
    fr: "physique*|en (?:bonne )?forme|bonne forme|entraine*|endurance",
    es: "fisic*|en (?:buena )?forma|entrena*|resistencia",
  },
];

const MONTHS: Claim[] = [
  { en: "january", fr: "janvier", es: "enero" },
  { en: "february", fr: "fevrier", es: "febrero" },
  { en: "march", fr: "mars", es: "marzo" },
  { en: "april", fr: "avril", es: "abril" },
  { en: "(?<=(?:in|of|from|until|to|and|mid|early|late|by|through) )may|may(?= (?:and|to|or|until|through)[^a-z])", fr: "mai", es: "mayo" },
  { en: "june", fr: "juin", es: "junio" },
  { en: "july", fr: "juillet", es: "julio" },
  { en: "august", fr: "aout", es: "agosto" },
  { en: "september", fr: "septembre", es: "septiembre|setiembre" },
  { en: "october", fr: "octobre", es: "octubre" },
  { en: "november", fr: "novembre", es: "noviembre" },
  { en: "december", fr: "decembre", es: "diciembre" },
];

const SEASONS: Claim[] = [
  { en: "winter*", fr: "hiver*", es: "inviern*|invernal*" },
  // "été" is also a verb, "spring" is also water.
  {
    en: "in (?:the )?spring|springtime|spring(?= (?:and|or|to|snow|flowers|months)[^a-z])|(?<=(?:and|or|to) )spring",
    fr: "printemps|printanier*",
    es: "primaver*",
    also: { en: "spring" },
  },
  { en: "summer*", fr: "(?<=en |l'|d'|cet |plein )ete|estiva*", es: "verano*|veranieg*|estiva*" },
  { en: "autumn*|in (?:the )?fall", fr: "automn*", es: "oton*" },
  { en: "all year|year round|(?:any|every|all) seasons?", fr: "toute l'annee|(?:en )?toutes? saisons?", es: "todo el ano|cualquier (?:epoca|estacion)" },
  { en: "snow*|ice|icy", fr: "neige*|enneige*|glace*|vergla*", es: "nieve*|nevad*|hielo|helad*" },
  {
    en: "rain*|storm*|sunny|temperature*|cold|colder|hot|heat|warm(?! (?:welcome|hospitality))|warmer",
    fr: "pluie*|orage*|ensoleille*|temperature*|froid*|chaude?s?|chaleurs?",
    es: "lluvi*|tormenta*|solead*|temperatura*|fri[oa]s?|calor|caluros*|calientes?|calid[oa]s?(?! (?:acogida|bienvenida|hospitalidad))",
  },
];

const PLACES_TO_SEE: Claim[] = [
  { en: "waterfall*|cascade*", fr: "cascade*|chutes? d'eau", es: "cascada*|catarata*|saltos? de agua" },
  { en: "lakes?", fr: "lacs?", es: "lagos?|lagunas?" },
  { en: "rivers?|streams?", fr: "riviere*|ruisseau*|torrents?|oueds?", es: "rios?|arroyo*|torrente*", also: { en: "wadi*|water" } },
  { en: "gorges?|canyon*", fr: "gorges?|canyon*", es: "garganta*|canon|canones|desfiladero*" },
  { en: "forest*|woods?|woodland*", fr: "foret*|bois", es: "bosque*" },
  { en: "desert*", fr: "desert*", es: "desiert*" },
  {
    en: "seas?(?! level)|ocean*|beach*",
    fr: "(?<!niveau de la )mers?|ocean*|plages?",
    es: "(?<!nivel del )mar|mares|oceano*|playas?",
  },
  { en: "markets?|souks?", fr: "souks?|marches? (?:hebdomadaire*|loca*|berbere*)", es: "mercado*|zocos?", also: { fr: "marches?" } },
  { en: "kasbah*|mosque*|shrine*", fr: "kasbah*|casbah*|mosquee*|marabout*|sanctuaire*", es: "kasbah*|alcazaba*|mezquita*|santuario*|morabito*" },
  { en: "berber*|amazigh*", fr: "berbere*|amazigh*", es: "bereber*|amazig*" },
  { en: "wildlife|animals?|eagle*|monkey*|macaque*|mouflon*", fr: "faune|animaux|aigle*|singe*|macaque*|mouflon*", es: "fauna|animales|aguila*|monos?|macaco*|muflon*" },
];

const ACTIVITIES: Claim[] = [
  { en: "bik*|cycl*|mountain bik*", fr: "velos?|vtt|cyclis*|cyclable*", es: "bici*|btt|ciclis*" },
  { en: "horse*|on horseback", fr: "cheva*|equestre*|equitation", es: "caball*|ecuestre*|equitacion" },
  { en: "ski*", fr: "ski*", es: "esqui*" },
  { en: "camels?", fr: "chameau*|dromadaire*", es: "camell*|dromedari*" },
  { en: "rock climbing|scrambl*", fr: "escalad*", es: "escalad*", also: { en: "climbing" } },
];

const OPINIONS: Claim[] = [
  { en: "highest|tallest", fr: "plus haute?s?|culminant*", es: "mas alt[oa]s?" },
  { en: "oldest", fr: "plus (?:ancien*|vieux|vieille*)", es: "mas antigu[oa]s?" },
  {
    en: "largest|biggest|longest",
    fr: "plus (?:grande?s?|longs?|longues?)",
    es: "mas (?:grandes?|larg[oa]s?)|mayor",
    also: { en: "larger|bigger|longer", fr: "grande?s?|longs?|longues?", es: "grandes?|larg[oa]s?" },
  },
  {
    en: "best|finest|greatest|most (?!of[^a-z])[a-z]+|unique*|perfect*|ideal*|unforgettable|incredible|amazing|breathtaking|stunning|spectacular|exceptional*|magical|extraordinary|paradise|world class|ultimate|must see|unrivall?ed",
    fr: "meilleur*|plus (?:beau|beaux|belles?)|uniques?|parfaite?s?|ideal*|inoubliable*|incroyable*|exceptionnel*|spectaculaire*|magique*|extraordinaire*|a couper le souffle|epoustouflant*|paradis*|incomparable*",
    es: "mejor|mejores|mas (?:bell|bonit|hermos)[oa]s?|unic[oa]s?|perfect*|ideal*|inolvidable*|increible*|excepcional*|espectacular*|magic[oa]s?|extraordinari*|impresionante*|paraiso*|incomparable*",
  },
  {
    en: "famous*|renowned|well known|popular|iconic|legendary",
    fr: "celebre?s?|renomme*|connue?s?|populaire*|emblematique*|incontournable*|mythique*|legendaire*|reputee?s?",
    es: "famos*|celebres?|renombrad*|conocid*|popular*|emblematic*|imprescindible*|mitic*|legendari*",
  },
  {
    en: "ancient|historic*|centuries old|age old|millenni*",
    fr: "millenair*|ancestra*|historique*|seculaire*",
    es: "milenari*|ancestra*|historic*|centenari*",
    also: { en: "old|oldest|centur*", fr: "ancien*|vieux|vieil*|siecles?", es: "antigu*|viej*|siglos?" },
  },
  {
    en: "reviews?|testimonial*|satisf*|trusted|loved by|favou?rite*",
    fr: "avis|temoign*|satisf*|plebiscit*|de confiance|prefere(?:e|s|es)?",
    es: "resenas?|opiniones|testimoni*|satisf*|de confianza|valorad*|favorit*|preferid*",
  },
  { en: "24 ?/ ?7|24 hours a day|day and night", fr: "24 ?h? ?/ ?24|7 ?j? ?/ ?7|24 ?/ ?7|jour et nuit", es: "24 horas al dia|24 ?/ ?7|dia y noche" },
];

const CLAIMS = [
  ...SKILLS_AND_TITLES, ...SAFETY, ...PRICES, ...SERVICES, ...DIFFICULTY,
  ...MONTHS, ...SEASONS, ...PLACES_TO_SEE, ...ACTIVITIES, ...OPINIONS,
];

const toPattern = (words: string) =>
  new RegExp(`(?<![a-z0-9])(?:${words.replaceAll("*", "[a-z]*").replaceAll(" ", "[ -]")})(?![a-z0-9])`, "g");

const inEach = (read: (locale: ContentLocale) => string | undefined) =>
  Object.fromEntries(CONTENT_LOCALES.map((locale) => [locale, toPattern(read(locale) ?? "(?!)")])) as Record<ContentLocale, RegExp>;

const PATTERNS = CLAIMS.map((claim) => ({ says: inEach((locale) => claim[locale]), proves: inEach((locale) => claim.also?.[locale]) }));

/** A folded text and its language. */
export type Told = { text: string; locale: ContentLocale };

/** The claims of a folded text that none of the sources makes. */
export function newClaims({ text, locale }: Told, sources: readonly Told[]): Span[] {
  return PATTERNS.flatMap(({ says, proves }) => {
    const found = spansOf(text, says[locale]);
    if (found.length === 0) return [];
    const isKnown = sources.some((source) => [says, proves].some((words) => source.text.search(words[source.locale]) >= 0));
    return isKnown ? [] : found;
  });
}
