import type { PhotoName } from "../content";
import { typeset, unitSpacing } from "./typography";

/**
 * English texts of the public site: the reference dictionary. French and Spanish
 * are typed `Dictionary`, so a missing or extra key breaks the build.
 * In titles, `*words*` are the italic Playfair accent and `\n` is a line break (see <Rich>).
 * Owner's rule: do not invent trips, prices or facts.
 */

const WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"];
/** "Six", "Nine", "15": numbers in running text, as on the original site. */
const count = (n: number) => WORDS[n] ?? String(n);
const word = (n: number) => count(n).toLowerCase();
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export const en = typeset({
  /** Shown in the language menu, in the language itself. */
  name: "English",
  ogLocale: "en_GB",
  /** Locale of dates and numbers. */
  dateLocale: "en-GB",
  skip: "Skip to content",

  meta: {
    homeTitle: "Wild Haven: High Atlas treks and hikes, Morocco",
    description:
      "Treks of two to eight days in the High Atlas with a local mountain guide: Toubkal, 4,167 m, Lake Ifni, the Azzaden and Amizmiz valleys. Transfers included.",
    treksTitle: "High Atlas treks in Morocco, with a local guide",
    treksDescription:
      "Treks in the High Atlas with transfers from Marrakech: Toubkal, Lake Ifni, the Azzaden and Amizmiz valleys. Stages, nights and what is included.",
    excursionsTitle: "Excursions around Ouirgane, High Atlas, Morocco",
    /** `names`: the excursions published today. */
    excursionsDescription: (names: string) => `Excursions of a few hours or a day in the High Atlas, south of Marrakech: ${names}.`,
    bookTitle: "Request a booking: treks in the High Atlas",
    bookDescription:
      "Choose a trek or an excursion in the High Atlas and send us your request. Every trek includes transfers from Marrakech, a mountain guide and lunch.",
    notFound: "Page not found",
  },

  nav: {
    main: "Main",
    footer: "Footer",
    menu: "Menu",
    breadcrumb: "Breadcrumb",
    home: "Home",
    homeLabel: "Wild Haven, home",
    treks: "Treks",
    excursions: "Excursions",
    destinations: "Destinations",
    guides: "Travel guides",
    about: "About us",
    reviews: "Reviews",
    book: "Book",
    language: "Language",
  },

  alts: {
    "discover-villages-of-toubkal.jpg": "Walkers on a path above a mountain village with a red minaret",
    "ouirgane-trekking.jpg": "A line of walkers crossing red rocks below cliffs",
    "ouirgane-hiking.jpg": "A lake with low water between hills dotted with trees",
    "hiking-ascent-mount-toubkal-01.jpg": "Stone mountain refuge with arched windows and tents along its wall",
    "hiking-ascent-mount-toubkal-04.jpg": "Stony riverbed with orange autumn trees and juniper slopes",
    "hiking-ascent-mount-toubkal-05.jpg": "Hikers resting on a stony path above a valley",
    "hiking-in-amizmiz-valley.jpg": "Green terraced fields with stone walls, snowy mountains in the distance",
    "berber-experience-cooking-class.jpg": "Three tagines ready to cook, with spices and olives on low round tables",
  } satisfies Record<PhotoName, string>,

  /** Lengths and counts. */
  days: (n: number) => (n === 1 ? "1 day" : `${n} days`),
  /** Shown instead of the number of days for a trip offered in several lengths. */
  options: (n: number) => plural(n, "option", "options"),
  /** "from two to eight days" (`min` < `max`) or "two days long". */
  daysRange: (min: number, max: number) =>
    min === max ? `${word(min)} ${min === 1 ? "day" : "days"} long` : `from ${word(min)} to ${word(max)} days`,

  kinds: { trek: "Trek", excursion: "Excursion" },
  /** Labels of the difficulty meter (index = level, 0 = not shown). */
  levels: ["", "Easy", "Moderate", "Hard", "Very hard"],
  notIncluded: { excursion: "Personal expenses", trek: "Personal expenses\nSoft drinks" },

  whatsapp: {
    name: "WhatsApp",
    label: "Write to us on WhatsApp",
    /** Above the two numbers of the dashboard. */
    choose: "Which number would you like to write to?",
    /** The last line tells the team which language to answer in. */
    hello: "Hello, I would like to ask about your treks and excursions.\nLanguage: English",
    /** About a trip. `details`: what the visitor chose in the form (date, people), each on its line. */
    trip: (title: string, url: string, details = "") =>
      `Hello, I would like to ask about "${title}".\n${url}${details}\nLanguage: English`,
  },

  home: {
    kicker: "Ouirgane · High Atlas · Morocco",
    title: "Walk the High Atlas\nfrom *Ouirgane*",
    lede: "Treks of two to eight days around Toubkal, and excursions near Ouirgane, about 60 km south of Marrakech.",
    seeTreks: "See the treks",
    seeExcursions: "See the excursions",
    facts: {
      guide: "A local mountain guide on every trek",
      transfers: "Transfers from Marrakech included on the treks",
      reply: "We reply by email or phone",
    },
    listTitle: (hasExcursions: boolean): string => (hasExcursions ? "Our *treks and excursions*" : "Our *treks*"),
    listLede: (treks: number, excursions: number) => {
      const walks = `${count(treks)} ${treks === 1 ? "trek" : "treks"}`;
      return `${walks}${excursions > 0 ? ` and ${word(excursions)} ${excursions === 1 ? "excursion" : "excursions"}` : ""} in the High Atlas.`;
    },
    allTreks: (n: number) => (n === 1 ? "See the trek" : `See the ${n} treks`),
    allExcursions: (n: number) => (n === 1 ? "See the excursion" : `See the ${n} excursions`),
    destinationsTitle: "Where we *walk*",
    allDestinations: "All destinations",
    aboutTitle: "The valleys around *Toubkal*",
    aboutText: [
      "We walk in and around Toubkal National Park, from Ouirgane, a Berber village about 60 km south of Marrakech, and from Imlil, at the foot of Toubkal.",
      "Walk the Azzaden valley to Imlil, camp by Lake Ifni, or climb Toubkal: at 4,167 m, the highest point in North Africa.",
    ],
    aboutLink: "About us",
    includedTitle: "What *every trek* includes",
    reviewsTitle: "What our travellers *say*",
    allReviews: "All reviews",
    allGuides: "All travel guides",
  },

  /** What every trek includes (keys: INCLUDED in ../content.ts). */
  included: {
    guide: { title: "A mountain guide", text: "A local guide walks with you." },
    transfers: {
      title: "Pick-up and return",
      text: "Transfers from and back to your accommodation in Marrakech are included.",
    },
    nights: {
      title: "Luggage and accommodation",
      text: "Mules carry the luggage and the food, and you sleep in village homes, gites, refuges or tents. Only the well-being week differs: riad or hotel nights, without mules.",
    },
    meals: {
      title: "Meals",
      text: "Lunch on every walking day, and on most treks dinner and breakfast too. Vegetarian meals on request.",
    },
  },

  conditions: {
    title: "Before *you come*",
    payment: {
      title: "Booking and payment",
      text: "For a trek, you pay a 30% deposit four weeks before you arrive and the other 70% in cash on arrival, in euros, dollars, pounds or dirhams.",
    },
    bring: { title: "What to bring", text: "Comfortable clothes and walking shoes, sunglasses, a hat, sun cream and a camera." },
    pickup: {
      title: "Pick-up",
      text: "If your hotel cannot be reached by car, for example inside the medina, we meet you at the nearest car park.",
    },
  },

  /** Last band before the footer. */
  call: {
    title: "Plan *your trip*",
    text: "Tell us where you would like to walk, when, and how many of you there are. We reply by email or phone to agree on the details. No payment is taken on this site.",
    book: "Request a booking",
  },

  footer: {
    tagline: "Treks and excursions in the High Atlas, Morocco.",
    explore: "Explore",
    contact: "Contact",
    phone: "Phone",
    licence: "Licence",
    privacy: "Privacy",
  },

  treks: {
    title: "Treks in the *High Atlas*",
    lede: (n: number, range: string) =>
      `${count(n)} ${n === 1 ? "journey" : "journeys"} on foot around Toubkal and in the valleys near Marrakech, ${range}.`,
    ledeFallback: "Journeys on foot of several days around Toubkal and in the valleys near Marrakech.",
    jump: "Choose a length",
    compareTitle: "Compare *the treks*",
    compareCaption: "From the shortest to the longest.",
  },

  /** Columns of the comparison table. */
  compare: { name: "Trek", length: "Length", start: "Start", end: "End", level: "Difficulty" },

  excursions: {
    title: "Excursions *around Ouirgane*",
    lede: "A few hours or a whole day in the mountains around Ouirgane, with no overnight stay.",
  },

  /** Trek length groups (keys: TREK_GROUPS in ../content.ts). */
  trekGroups: {
    short: { label: "2 or 3 days", title: "Two or three days", intro: "A first taste of the valleys, or the summit of Toubkal in two days." },
    mid: { label: "4 to 6 days", title: "Four to six days", intro: "Ouirgane to Imlil on foot, Toubkal with a training day, or the Amizmiz valley." },
    long: { label: "7 days or more", title: "Seven days or more", intro: "Lake Ifni and the summit of Toubkal, or a quiet week in Ouirgane." },
  },

  trip: {
    facts: "Key facts",
    length: "Length",
    level: "Difficulty",
    start: "Start",
    end: "End",
    distance: "Distance",
    ascent: "Ascent",
    /** Destinations of the trip. */
    places: "Area",
    book: "Request a booking",
    /** Under the buttons. */
    bookNote: "This is only a request: no payment is taken on this site. We reply by email or phone.",
    untranslated: "This page is not translated yet: part of its text is in English.",
    description: "The trip",
    highlights: "Highlights",
    day: (n: number) => `Day ${n}`,
    days: "Day by day",
    /** One-day trips: the plan is a list of steps. */
    steps: "Step by step",
    choices: "Choose your option",
    choicesText: "The one you pick is added to your booking request.",
    included: "Included",
    notIncluded: "Not included",
    includedTitle: "What is included",
    extras: "Optional, on request",
    tip: "The guide's advice",
    practical: "Practical information",
    faq: "Questions and answers",
    reviews: "Reviews of this trip",
    similar: "You may *also like*",
    photoAlt: (title: string, n: number, total: number) => `${title}: photo ${n} of ${total}`,
    photos: (n: number) => `See the ${n} photos`,
    closePhotos: "Close",
  },

  /** Map of a trip. Plain strings only: they are passed to the browser. */
  map: {
    title: "Map",
    open: "Open the interactive map",
    openGoogle: "Show the map",
    googleNote: "This map is hosted by Google My Maps. Google may set cookies once it is shown.",
    googlePrivacy: "Google's privacy policy",
    googleLink: "Open this map on Google's site",
    dayFilter: "Choose a day",
    wholeTrip: "Whole trip",
    loading: "Loading the map…",
    recentre: "Recentre the map",
    previous: "Previous place",
    next: "Next place",
    startLink: "Starting point in Google Maps",
    illustrative: "The dashed lines give the order of the stops, not the path between them.",
    orientation: "This map gives a general idea only: do not use it to navigate in the mountains.",
    noBasemap: "The background map is not available right now. The places and the route are still shown.",
    noMap: "The interactive map cannot be shown on this device. The sketch shows the places and the route.",
    sketch: "Sketch of the trip, from its start to its finish",
    unconfirmed: "Not on the map yet",
    modes: { car: "By car", walk: "On foot", horse: "On horseback" },
    /** Where the line drawn between two stops comes from. */
    kinds: {
      recorded: "GPS track confirmed by our team",
      drawn: "Path drawn by hand, approximate",
      computed: "Calculated route, approximate",
    },
    link: "Link between two stops, not a path",
    start: "Start",
    end: "Finish",
    pin: "Stop {number}: {name}",
    /** Labels of the map's own controls. */
    controls: {
      title: "Map of the trip",
      zoomIn: "Zoom in",
      zoomOut: "Zoom out",
      enterFullscreen: "Full screen",
      exitFullscreen: "Leave full screen",
      attribution: "Map credits",
      ctrlScroll: "Use Ctrl + scroll to zoom the map",
      cmdScroll: "Use ⌘ + scroll to zoom the map",
      twoFingers: "Use two fingers to move the map",
    },
  },

  book: {
    title: "Request *a booking*",
    lede: "It takes a minute, and no payment is taken here.",
  },

  notFound: {
    title: "Page *not found*",
    text: "This page does not exist or has moved.",
    back: "Back to the home page",
  },
}, unitSpacing);

export type Dictionary = typeof en;
