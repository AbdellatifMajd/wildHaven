import type { BookingMessage, Dictionary } from "./en";

/** French texts of the public site (same keys as ./en.ts, the reference). Visitors are addressed as « vous ». */

const WORDS = ["Aucun", "Un", "Deux", "Trois", "Quatre", "Cinq", "Six", "Sept", "Huit", "Neuf", "Dix", "Onze", "Douze"];
const count = (n: number) => WORDS[n] ?? String(n);
const word = (n: number) => count(n).toLowerCase();
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
/** "de deux", "d'un" */
const from = (n: number) => (n === 1 ? "d'un" : `de ${word(n)}`);

export const fr: Dictionary = {
  name: "Français",
  ogLocale: "fr_FR",
  dateLocale: "fr-FR",
  skip: "Aller au contenu",

  meta: {
    homeTitle: "Wild Heaven : treks dans le Haut Atlas",
    description:
      "Treks de deux à huit jours dans le Haut Atlas : la vallée d'Azzaden, Imlil, le lac d'Ifni, la vallée d'Amizmiz et le sommet du Toubkal à 4 167 m.",
    treksTitle: "Treks et circuits dans le Haut Atlas",
    bookTitle: "Réserver un trek dans le Haut Atlas",
    bookDescription:
      "Choisissez un trek ou un circuit dans le Haut Atlas et envoyez-nous votre demande. Chaque trek comprend les transferts depuis Marrakech, un guide de montagne et le déjeuner.",
    notFound: "Page introuvable",
  },

  nav: {
    main: "Principal",
    footer: "Pied de page",
    activities: "Activités",
    treks: "Treks et circuits",
    home: "Accueil",
    homeLabel: "Wild Heaven, accueil",
    book: "Réserver un voyage",
    bookShort: "Réserver",
    language: "Langue",
  },

  alts: {
    "discover-villages-of-toubkal.jpg": "Un randonneur sur le sentier au-dessus d'un village de pierre",
    "ouirgane-trekking.jpg": "Une file de randonneurs traversant une vallée rocheuse",
    "ouirgane-hiking.jpg": "Un lac entre des pentes boisées",
    "hiking-ascent-mount-toubkal-01.jpg": "Un refuge de montagne et des tentes sous des sommets rocheux",
    "hiking-ascent-mount-toubkal-02.jpg": "Un groupe déjeunant à une table en plein air",
    "hiking-ascent-mount-toubkal-03.jpg": "Un groupe partageant un tajine à l'intérieur",
    "hiking-ascent-mount-toubkal-04.jpg": "Une large vallée rocheuse aux arbres d'automne sous un ciel bleu",
    "hiking-ascent-mount-toubkal-05.jpg": "Des randonneurs sur un sentier caillouteux au-dessus d'une vallée",
    "hiking-ascent-to-mount-of-toubkal.jpg": "Des randonneurs sur l'arête rocheuse du sommet",
    "hiking-in-amizmiz-valley.jpg": "Des champs verts en terrasses dans une vallée",
    "trek-morocco-high-atlas.jpg": "Un randonneur entre rochers et neige dans une haute vallée",
    "mount-toubkal-trek.jpg": "Trois randonneurs au repos au-dessus des chaînes de montagnes",
  },

  days: (n) => (n === 1 ? "1 jour" : `${n} jours`),
  count,
  daysRange: (min, max) => (min === max ? `d'une durée ${from(min)} jours` : `${from(min)} à ${word(max)} jours`),
  or: " ou ",

  levels: ["", "Facile", "Montées douces", "Un vrai effort de montagne", "Exigeant"],
  starts: "Départ",
  excursionSchedule: "Départ à 9 h de votre hébergement à Marrakech, retour à 17 h.",
  notIncluded: { excursion: "dépenses personnelles", trek: "dépenses personnelles, sodas" },
  whatsappHello: "Bonjour, je voudrais des informations sur un voyage au départ d'Ouirgane.",
  whatsappLabel: "Écrivez-nous sur WhatsApp",

  home: {
    eyebrow: "Ouirgane · Haut Atlas · Maroc",
    title: "Marchez dans le Haut Atlas\ndepuis *Ouirgane*",
    chooseActivity: "Choisir une activité",
    aboutEyebrow: "Où nous marchons",
    aboutTitle: "Treks et circuits dans les vallées autour du *Toubkal*",
    intro:
      "Treks et circuits de deux à huit jours autour du parc national du Toubkal : depuis Ouirgane, un village berbère à environ 60 km au sud de Marrakech, et depuis Imlil, au pied du Toubkal.",
    aboutSubtitle: "Des vallées paisibles, un lac de montagne et *le toit de l'Afrique du Nord*",
    aboutText:
      "Marchez dans la vallée d'Azzaden jusqu'à Imlil, campez au bord du lac d'Ifni ou montez au Toubkal : à 4 167 m, le point culminant de l'Afrique du Nord.",
    highlightsEyebrow: "À la une",
    highlightsTitle: (n) => (n === 1 ? "Commencez par *ce trek*" : "Commencez par *ces deux treks*"),
    seeTrip: "Voir le voyage",
    activitiesEyebrow: "Activités",
    activitiesTitle: "Choisissez votre *trek*",
    activitiesLede: (n) => `${count(n)} treks et circuits dans le Haut Atlas.`,
    includedEyebrow: "Inclus",
    includedTitle: "Ce que *chaque voyage* comprend",
  },

  included: {
    guide: { title: "Un guide de montagne", text: "Chaque trek comprend un guide de montagne local." },
    transfers: {
      title: "Prise en charge et retour",
      text: "Les transferts depuis et vers votre hébergement à Marrakech sont compris.",
    },
    nights: {
      title: "Mules et nuits",
      text: "Les mules portent les bagages et la nourriture. Vous dormez chez l'habitant, en gîte, en refuge, sous la tente ou, pendant la semaine bien-être, en riad ou à l'hôtel.",
    },
    meals: {
      title: "Repas",
      text: "Le déjeuner chaque jour et, sur la plupart des treks, le dîner et le petit-déjeuner aussi. Repas végétariens sur demande.",
    },
  },

  conditions: {
    eyebrow: "Bon à savoir",
    title: "Avant *votre venue*",
    payment: {
      title: "Réservation et paiement",
      text: "Un acompte de 30 % quatre semaines avant l'arrivée, les 70 % restants en espèces à votre arrivée. Euros, dollars, livres sterling ou dirhams.",
    },
    bring: {
      title: "À emporter",
      text: "Des vêtements confortables et des chaussures de marche, des lunettes de soleil, un chapeau, de la crème solaire et un appareil photo.",
    },
    food: { title: "Repas", text: "Repas végétariens sur demande." },
    pickup: {
      title: "Prise en charge",
      text: "Si votre hôtel n'est pas accessible en voiture, par exemple dans la médina, nous vous retrouvons au parking le plus proche.",
    },
  },

  footer: {
    eyebrow: "Quand vous voulez",
    title: "Partez d'*Ouirgane*",
    whatsapp: "Écrire sur WhatsApp",
    phone: "Téléphone",
    email: "E-mail",
  },

  treks: {
    title: "Treks et circuits",
    eyebrow: "Activités · Plusieurs jours",
    lede: (n, range) => `${count(n)} voyages à pied dans le Haut Atlas, ${range}.`,
    ledeFallback: "Des voyages à pied de plusieurs jours dans le Haut Atlas.",
    filterLabel: "Filtrer par durée",
    all: "Tous les treks et circuits",
  },

  trekGroups: {
    short: {
      label: "2 à 3 jours",
      title: "Deux et trois jours",
      intro: "Un premier aperçu des vallées, ou une montée rapide au sommet.",
    },
    mid: { label: "4 à 6 jours", title: "Quatre à six jours", intro: "Le temps de quitter les sentiers fréquentés." },
    long: { label: "7 jours ou plus", title: "Sept jours ou plus", intro: "De longues traversées, et une semaine plus calme à Ouirgane." },
  },

  activities: {
    groupLabel: "Afficher les activités",
    all: "Toutes",
    excursions: "Excursions d'une journée",
    treks: "Treks et circuits",
    excursion: "Excursion d'une journée",
    trek: "Trek",
    details: "Détails",
    book: "Réserver",
  },

  trip: {
    excursionList: "Excursions d'une journée",
    trekList: "Treks et circuits",
    excursionEyebrow: "Excursion d'une journée",
    trekEyebrow: "Treks et circuits",
    breadcrumb: "Fil d'Ariane",
    factsLabel: "Infos pratiques",
    length: "Durée",
    level: "Niveau",
    start: "Départ",
    times: "Horaires",
    book: "Réserver ce voyage",
    allExcursions: "Toutes les excursions",
    allTreks: "Tous les treks et circuits",
    see: "Voir le voyage",
    planEyebrow: "Jour par jour",
    planTitle: "Le programme, *jour par jour*",
    dayByDay: "Jour par jour",
    day: (n) => `Jour ${n}`,
    includedEyebrow: "Inclus",
    includedTitle: "Ce qui est *compris*",
    whatIsIncluded: "Ce qui est compris",
    included: "Compris",
    notIncluded: "Non compris",
    notIncludedInline: (items) => `Non compris : ${items}.`,
    photosEyebrow: "Photos",
    photosTitle: "Plus de *photos*",
    photoAlt: (title, n, total) => `${title} : photo ${n} sur ${total}`,
  },

  book: {
    eyebrow: "Réservation",
    title: "Réserver un voyage",
    lede: "Répondez à quelques questions, puis envoyez-nous votre demande.",
  },

  notFound: {
    eyebrow: "Erreur 404",
    title: "Page *introuvable*",
    text: "Cette page n'existe pas ou a été déplacée.",
    back: "Retour à l'accueil",
  },

  booking: {
    errors: {
      trip: "Veuillez choisir un voyage.",
      date: "Veuillez choisir une date, aujourd'hui ou plus tard.",
      adults: (max) => `Veuillez choisir entre 1 et ${max} adultes.`,
      children: (max) => `Veuillez choisir entre 0 et ${max} enfants.`,
      name: "Veuillez indiquer votre nom.",
      email: "Veuillez indiquer une adresse e-mail valide.",
      phone: "Veuillez indiquer un numéro de téléphone où vous joindre (6 à 20 caractères).",
      note: "Votre message est trop long (1 000 caractères au maximum).",
    },
    tooMany:
      "Vous avez envoyé plusieurs demandes en peu de temps. Veuillez patienter quelques minutes, ou envoyez-la sur WhatsApp ou par e-mail.",
    failed: "Désolés, nous n'avons pas pu envoyer votre demande. Veuillez réessayer, ou envoyez-la sur WhatsApp ou par e-mail.",
    offline: "Désolés, nous n'avons pas pu envoyer votre demande. Vérifiez votre connexion et réessayez.",
    message: ({ adults, children, trip, date, name, note }: BookingMessage) => {
      const total = adults + children;
      const solo = total === 1;
      const who =
        children > 0
          ? `${total} personnes (${plural(adults, "adulte", "adultes")} et ${plural(children, "enfant", "enfants")})`
          : `${total} personnes`;
      const what = trip ? `le voyage « ${trip} »` : "un voyage";
      return (
        (solo ? "Bonjour, je voyage en solo" : `Bonjour, nous sommes ${who}`) +
        ` et ${what} au départ d'Ouirgane ${solo ? "m'intéresse" : "nous intéresse"}. ` +
        (date
          ? `${solo ? "Je souhaiterais" : "Nous souhaiterions"} venir le ${date}.`
          : "Les dates ne sont pas encore fixées.") +
        ` Pouvez-vous ${solo ? "m'aider" : "nous aider"} à l'organiser ?` +
        (name ? ` Je m'appelle ${name}.` : "") +
        (note ? `\n\n${note}` : "")
      );
    },
    subject: (trip) => (trip ? `Demande de réservation : ${trip}` : "Demande de réservation"),
    thanks: (name) => (name ? `Merci, ${name}` : "Merci"),
    sentBooking: [
      "Nous avons bien reçu votre demande de réservation. Votre référence est ",
      ". Nous vous contacterons par e-mail ou par téléphone pour la confirmer.",
    ],
    sentQuestion: "Nous avons bien reçu votre message. Nous vous répondrons par e-mail pour vous aider à organiser votre voyage.",
    trip: "Quel voyage ?",
    notSure: "Je ne sais pas encore",
    date: "Quand ?",
    dateHint: "Pas encore fixé ? Vous pouvez laisser ce champ vide.",
    adults: "Adultes",
    children: "Enfants",
    fewerAdults: "Moins d'adultes",
    moreAdults: "Plus d'adultes",
    fewerChildren: "Moins d'enfants",
    moreChildren: "Plus d'enfants",
    name: "Votre nom",
    email: "E-mail",
    phone: "Téléphone",
    optional: " (facultatif)",
    note: "Autre chose ? (facultatif)",
    honeypot: "Laissez ce champ vide",
    sending: "Envoi…",
    sendBooking: "Envoyer la demande de réservation",
    sendQuestion: "Envoyer ma question",
    yourMessage: "Votre message",
    sendWhatsapp: "Envoyer sur WhatsApp",
    sendEmail: "Envoyer par e-mail",
    preferTalk: "Vous préférez parler ?",
    writeTo: "Écrivez à",
    call: "Appelez le",
  },
};
