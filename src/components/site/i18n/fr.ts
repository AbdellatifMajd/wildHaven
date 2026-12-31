import type { Dictionary } from "./en";
import { typeset } from "./typography";

/**
 * French texts of the public site (same keys as ./en.ts, the reference). Visitors are addressed
 * as « vous ». Ordinary spaces everywhere: `typeset` puts the non-breaking ones where French needs them.
 */

const WORDS = ["Aucun", "Un", "Deux", "Trois", "Quatre", "Cinq", "Six", "Sept", "Huit", "Neuf", "Dix", "Onze", "Douze"];
const count = (n: number) => WORDS[n] ?? String(n);
const word = (n: number) => count(n).toLowerCase();
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
/** "de deux", "d'un" */
const from = (n: number) => (n === 1 ? "d'un" : `de ${word(n)}`);

export const fr: Dictionary = typeset<Dictionary>({
  name: "Français",
  ogLocale: "fr_FR",
  dateLocale: "fr-FR",
  skip: "Aller au contenu",

  meta: {
    homeTitle: "Wild Haven : treks et randonnées dans le Haut Atlas, Maroc",
    description:
      "Treks de 2 à 8 jours dans le Haut Atlas, guide de montagne local et transferts compris : Toubkal, 4 167 m, lac d'Ifni, vallées d'Azzaden et d'Amizmiz.",
    treksTitle: "Treks et randonnées dans le Haut Atlas, Maroc",
    treksDescription:
      "Treks dans le Haut Atlas avec transferts depuis Marrakech : Toubkal, lac d'Ifni, vallées d'Azzaden et d'Amizmiz. Étapes, nuits et détail des prestations.",
    excursionsTitle: "Excursions autour d'Ouirgane, Haut Atlas, Maroc",
    excursionsDescription: (names) => `Excursions de quelques heures ou d'une journée dans le Haut Atlas : ${names}.`,
    bookTitle: "Demande de réservation, Haut Atlas, Maroc",
    bookDescription:
      "Choisissez un trek ou une excursion et envoyez votre demande. Les treks comprennent les transferts depuis Marrakech, un guide de montagne et le déjeuner.",
    notFound: "Page introuvable",
  },

  nav: {
    main: "Menu principal",
    footer: "Pied de page",
    menu: "Menu",
    breadcrumb: "Fil d'Ariane",
    home: "Accueil",
    homeLabel: "Wild Haven, accueil",
    treks: "Treks",
    excursions: "Excursions",
    destinations: "Destinations",
    guides: "Conseils",
    about: "Qui sommes-nous ?",
    reviews: "Avis",
    book: "Réserver",
    language: "Langue",
  },

  alts: {
    "discover-villages-of-toubkal.jpg": "Des randonneurs sur un sentier au-dessus d'un village de montagne au minaret rouge",
    "ouirgane-trekking.jpg": "Une file de randonneurs parmi des rochers rouges, au pied de falaises",
    "ouirgane-hiking.jpg": "Un lac aux eaux basses entre des collines boisées",
    "hiking-ascent-mount-toubkal-01.jpg": "Un refuge de montagne en pierre aux fenêtres en arc, avec des tentes le long de son mur",
    "hiking-ascent-mount-toubkal-04.jpg": "Un lit de rivière caillouteux, des arbres d'automne orangés et des pentes de genévriers",
    "hiking-ascent-mount-toubkal-05.jpg": "Des randonneurs font une pause sur un sentier caillouteux au-dessus d'une vallée",
    "hiking-in-amizmiz-valley.jpg": "Des champs verts en terrasses bordés de murets, des montagnes enneigées au loin",
    "berber-experience-cooking-class.jpg": "Trois tajines prêts à cuire, avec épices et olives, sur des tables basses",
  },

  days: (n) => (n === 1 ? "1 jour" : `${n} jours`),
  options: (n) => plural(n, "formule", "formules"),
  daysRange: (min, max) =>
    min === max ? `d'une durée ${from(min)} ${min === 1 ? "jour" : "jours"}` : `${from(min)} à ${word(max)} jours`,

  kinds: { trek: "Trek", excursion: "Excursion" },
  levels: ["", "Facile", "Modéré", "Difficile", "Très difficile"],
  notIncluded: { excursion: "Dépenses personnelles", trek: "Dépenses personnelles\nSodas" },

  whatsapp: {
    name: "WhatsApp",
    label: "Écrivez-nous sur WhatsApp",
    choose: "À quel numéro souhaitez-vous écrire ?",
    hello: "Bonjour, je souhaite des informations sur vos treks et vos excursions.\nLangue : français",
    trip: (title, url, details = "") =>
      `Bonjour, je souhaite des informations sur « ${title} ».\n${url}${details}\nLangue : français`,
  },

  home: {
    kicker: "Ouirgane · Haut Atlas · Maroc",
    title: "Randonnées dans le Haut Atlas\nau départ d'*Ouirgane*",
    lede: "Des treks de deux à huit jours autour du Toubkal, et des excursions près d'Ouirgane, à environ 60 km au sud de Marrakech.",
    seeTreks: "Voir les treks",
    seeExcursions: "Voir les excursions",
    facts: {
      guide: "Un guide de montagne local sur chaque trek",
      transfers: "Transferts depuis Marrakech compris dans les treks",
      reply: "Une réponse à votre demande, par e-mail ou par téléphone",
    },
    listTitle: (hasExcursions) => (hasExcursions ? "Nos *treks et excursions*" : "Nos *treks*"),
    listLede: (treks, excursions) => {
      const walks = `${count(treks)} ${treks < 2 ? "trek" : "treks"}`;
      const outings = `${excursions === 1 ? "une" : word(excursions)} ${excursions === 1 ? "excursion" : "excursions"}`;
      return `${walks}${excursions > 0 ? ` et ${outings}` : ""} dans le Haut Atlas.`;
    },
    allTreks: (n) => (n === 1 ? "Voir le trek" : `Voir les ${n} treks`),
    allExcursions: (n) => (n === 1 ? "Voir l'excursion" : `Voir les ${n} excursions`),
    destinationsTitle: "Nos *destinations*",
    allDestinations: "Toutes les destinations",
    aboutTitle: "Les vallées autour du *Toubkal*",
    aboutText: [
      "Nous marchons dans le parc national du Toubkal et dans les vallées voisines, au départ d'Ouirgane, un village berbère à environ 60 km au sud de Marrakech, et d'Imlil, au pied du Toubkal.",
      "Rejoignez Imlil par la vallée d'Azzaden, campez au bord du lac d'Ifni ou gravissez le Toubkal, point culminant de l'Afrique du Nord (4 167 m).",
    ],
    aboutLink: "Qui sommes-nous ?",
    includedTitle: "Ce que *chaque trek* comprend",
    reviewsTitle: "Ce qu'en disent *nos voyageurs*",
    allReviews: "Tous les avis",
    allGuides: "Tous les conseils",
  },

  included: {
    guide: { title: "Un guide de montagne", text: "Un guide local vous accompagne sur tous nos treks." },
    transfers: {
      title: "Prise en charge et retour",
      text: "Les transferts depuis et vers votre hébergement à Marrakech sont compris.",
    },
    nights: {
      title: "Portage et hébergement",
      text: "Les mules portent les bagages et la nourriture, et vous dormez chez l'habitant, en gîte, en refuge ou sous la tente. Seule la semaine bien-être diffère : nuits en riad ou à l'hôtel, sans mules.",
    },
    meals: {
      title: "Repas",
      text: "Le déjeuner est compris chaque jour de marche ; le dîner et le petit-déjeuner le sont aussi sur la plupart des treks. Repas végétariens sur demande.",
    },
  },

  conditions: {
    title: "Avant *de partir*",
    payment: {
      title: "Réservation et paiement",
      text: "Pour un trek, vous versez un acompte de 30 % quatre semaines avant votre arrivée, puis les 70 % restants en espèces à votre arrivée : euros, dollars, livres sterling ou dirhams.",
    },
    bring: {
      title: "À emporter",
      text: "Des vêtements confortables et des chaussures de marche, des lunettes de soleil, un chapeau, de la crème solaire et un appareil photo.",
    },
    pickup: {
      title: "Prise en charge",
      text: "Si votre hôtel n'est pas accessible en voiture, par exemple dans la médina, nous vous retrouvons au parking le plus proche.",
    },
  },

  call: {
    title: "Préparez *votre séjour*",
    text: "Dites-nous où et quand vous aimeriez marcher, et combien vous serez. Nous vous répondons par e-mail ou par téléphone pour convenir des détails. Il n'y a rien à payer sur ce site.",
    book: "Demander une réservation",
  },

  footer: {
    tagline: "Treks et excursions dans le Haut Atlas, au Maroc.",
    explore: "Explorer",
    contact: "Contact",
    phone: "Téléphone",
    licence: "Licence",
    privacy: "Confidentialité",
  },

  treks: {
    title: "Treks dans le *Haut Atlas*",
    lede: (n, range) =>
      `${n === 1 ? "Un trek" : `${count(n)} treks`} autour du Toubkal et dans les vallées proches de Marrakech, ${range}.`,
    ledeFallback: "Des treks de plusieurs jours autour du Toubkal et dans les vallées proches de Marrakech.",
    jump: "Choisir une durée",
    compareTitle: "Comparer *les treks*",
    compareCaption: "Du plus court au plus long.",
  },

  compare: { name: "Trek", length: "Durée", start: "Départ", end: "Arrivée", level: "Difficulté" },

  excursions: {
    title: "Excursions *autour d'Ouirgane*",
    lede: "Quelques heures ou une journée entière dans les montagnes autour d'Ouirgane, sans nuit sur place.",
  },

  trekGroups: {
    short: {
      label: "2 ou 3 jours",
      title: "Deux ou trois jours",
      intro: "Un premier aperçu des vallées, ou le sommet du Toubkal en deux jours.",
    },
    mid: { label: "4 à 6 jours", title: "Quatre à six jours", intro: "D'Ouirgane à Imlil à pied, le Toubkal avec une journée d'entraînement, ou la vallée d'Amizmiz." },
    long: { label: "7 jours ou plus", title: "Sept jours ou plus", intro: "Le lac d'Ifni et le sommet du Toubkal, ou une semaine calme à Ouirgane." },
  },

  trip: {
    facts: "L'essentiel",
    length: "Durée",
    level: "Difficulté",
    start: "Départ",
    end: "Arrivée",
    distance: "Distance",
    ascent: "Dénivelé positif",
    places: "Secteur",
    book: "Demander une réservation",
    bookNote: "Vous envoyez une simple demande : il n'y a rien à payer sur ce site. Nous vous répondons par e-mail ou par téléphone.",
    untranslated: "Cette page n'est pas encore traduite : une partie du texte est en anglais.",
    description: "Le parcours",
    highlights: "Les points forts",
    day: (n) => `Jour ${n}`,
    days: "Jour par jour",
    steps: "Le programme",
    choices: "Choisissez votre formule",
    choicesText: "Elle sera indiquée dans votre demande de réservation.",
    included: "Compris",
    notIncluded: "Non compris",
    includedTitle: "Ce qui est compris",
    extras: "En option, sur demande",
    tip: "Le conseil du guide",
    practical: "Informations pratiques",
    faq: "Questions fréquentes",
    reviews: "Avis des voyageurs",
    similar: "À voir *aussi*",
    photoAlt: (title, n, total) => `${title} : photo ${n} sur ${total}`,
    photos: (n) => `Voir les ${n} photos`,
    closePhotos: "Fermer",
  },

  map: {
    title: "Carte",
    open: "Ouvrir la carte interactive",
    openGoogle: "Afficher la carte",
    googleNote: "Cette carte est hébergée par Google My Maps. Google peut déposer des cookies dès qu'elle s'affiche.",
    googlePrivacy: "Règles de confidentialité de Google",
    googleLink: "Ouvrir cette carte sur le site de Google",
    dayFilter: "Choisir une journée",
    wholeTrip: "Tout le parcours",
    loading: "Chargement de la carte…",
    recentre: "Recentrer la carte",
    previous: "Lieu précédent",
    next: "Lieu suivant",
    startLink: "Point de départ dans Google Maps",
    illustrative: "Les pointillés donnent l'ordre des étapes, pas le chemin entre elles.",
    orientation: "Carte indicative : ne l'utilisez pas pour vous orienter en montagne.",
    noBasemap: "Le fond de carte est indisponible pour le moment. Les lieux et les tracés restent affichés.",
    noMap: "La carte interactive ne peut pas s'afficher sur cet appareil. Le croquis montre les lieux et les tracés.",
    sketch: "Croquis du parcours, du départ à l'arrivée",
    unconfirmed: "Pas encore placé sur la carte",
    modes: { car: "En voiture", walk: "À pied", horse: "À cheval" },
    kinds: {
      recorded: "Tracé GPS confirmé par notre équipe",
      drawn: "Tracé dessiné à la main, à titre indicatif",
      computed: "Itinéraire calculé, à titre indicatif",
    },
    link: "Liaison entre deux étapes, pas un chemin",
    start: "Départ",
    end: "Arrivée",
    pin: "Étape {number} : {name}",
    controls: {
      title: "Carte du parcours",
      zoomIn: "Zoomer",
      zoomOut: "Dézoomer",
      enterFullscreen: "Plein écran",
      exitFullscreen: "Quitter le plein écran",
      attribution: "Crédits de la carte",
      ctrlScroll: "Utilisez Ctrl + molette pour zoomer sur la carte",
      cmdScroll: "Utilisez ⌘ + molette pour zoomer sur la carte",
      twoFingers: "Utilisez deux doigts pour déplacer la carte",
    },
  },

  book: {
    title: "Demande *de réservation*",
    lede: "Une minute suffit, et il n'y a rien à payer ici.",
  },

  notFound: {
    title: "Page *introuvable*",
    text: "Cette page n'existe pas ou a été déplacée.",
    back: "Retour à l'accueil",
  },
});
