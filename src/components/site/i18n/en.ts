import type { PhotoName } from "../content";

/**
 * English texts of the public site: the reference dictionary. French and Spanish
 * are typed `Dictionary`, so a missing or extra key breaks the build.
 * In titles, `*words*` are the italic Playfair accent and `\n` is a line break (see <Rich>).
 * Owner's rule: do not invent trips, prices or facts.
 */

const WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"];
/** "Six", "Nine", "15": numbers in running text, as on the original site. */
const count = (n: number) => WORDS[n] ?? String(n);
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export const en = {
  /** Shown in the language menu, in the language itself. */
  name: "English",
  ogLocale: "en_GB",
  /** Locale of dates in the booking message. */
  dateLocale: "en-GB",
  skip: "Skip to content",

  meta: {
    homeTitle: "Wild Haven: treks in the High Atlas",
    description:
      "Treks of two to eight days in the High Atlas: the Azzaden Valley, Imlil, Lake Ifni, the Amizmiz valley and the summit of Toubkal at 4,167 m.",
    treksTitle: "Treks and tours in the High Atlas",
    excursionsTitle: "Excursions around Ouirgane",
    excursionsDescription:
      "Excursions with no overnight stay around Ouirgane, in the High Atlas mountains south of Marrakech.",
    bookTitle: "Book a trek in the High Atlas",
    bookDescription:
      "Choose a trek or tour in the High Atlas and send us your request. Every trek includes transfers from Marrakech, a mountain guide and lunch.",
    notFound: "Page not found",
  },

  nav: {
    main: "Main",
    footer: "Footer",
    activities: "Activities",
    treks: "Treks and tours",
    home: "Home",
    homeLabel: "Wild Haven, home",
    book: "Book a trip",
    /** Header button on phones, where the full label does not fit. */
    bookShort: "Book",
    language: "Language",
  },

  alts: {
    "discover-villages-of-toubkal.jpg": "A walker on the path above a stone village",
    "ouirgane-trekking.jpg": "A line of walkers crossing a rocky valley",
    "ouirgane-hiking.jpg": "A lake between wooded mountain slopes",
    "hiking-ascent-mount-toubkal-01.jpg": "A mountain refuge with tents below rocky peaks",
    "hiking-ascent-mount-toubkal-04.jpg": "A wide rocky valley with autumn trees under a blue sky",
    "hiking-ascent-mount-toubkal-05.jpg": "Walkers on a stony path above a valley",
    "hiking-ascent-to-mount-of-toubkal.jpg": "Walkers on the rocky summit ridge",
    "hiking-in-amizmiz-valley.jpg": "Green terraced fields in a valley",
    "trek-morocco-high-atlas.jpg": "A walker among rocks and snow in a high valley",
    "mount-toubkal-trek.jpg": "Three walkers resting above the mountain ranges",
    "berber-experience-cooking-class.jpg": "Tagines and small dishes laid on a round table",
    "atlas-landscape-with-mule-ride-in-mountain.jpg": "The green Ouirgane Valley seen from above",
  } satisfies Record<PhotoName, string>,

  /** Lengths and counts. */
  days: (n: number) => (n === 1 ? "1 day" : `${n} days`),
  /** Shown instead of the number of days for a trip offered in several lengths. */
  options: (n: number) => plural(n, "option", "options"),
  count,
  /** "from two days to eight" (`min` < `max`) or "two days long". */
  daysRange: (min: number, max: number) =>
    min === max
      ? `${count(min).toLowerCase()} days long`
      : `from ${count(min).toLowerCase()} days to ${count(max).toLowerCase()}`,
  /** " or " between two phone numbers. */
  or: " or ",

  /** Labels of the difficulty meter (index = level, 0 = not shown). */
  levels: ["", "Easy", "Gentle climbs", "A full mountain effort", "Demanding"],
  starts: "Starts",
  notIncluded: { excursion: "personal expenses", trek: "personal expenses, soft drinks" },
  whatsappHello: "Hello, I would like to ask about a trip from Ouirgane.",
  whatsappLabel: "Write to us on WhatsApp",

  home: {
    eyebrow: "Ouirgane · High Atlas · Morocco",
    title: "Walk the High Atlas\nfrom *Ouirgane*",
    chooseActivity: "Choose an activity",
    aboutEyebrow: "Where we walk",
    aboutTitle: "Treks and tours in the valleys around *Toubkal*",
    intro:
      "Treks and tours of two to eight days around Toubkal National Park: from Ouirgane, a Berber village about 60 km south of Marrakech, and from Imlil, at the foot of Toubkal.",
    aboutSubtitle: "Quiet valleys, a mountain lake and *the roof of North Africa*",
    aboutText:
      "Walk the Azzaden Valley to Imlil, camp by Lake Ifni, or climb Toubkal: at 4,167 m, the highest point in North Africa.",
    highlightsEyebrow: "Highlights",
    highlightsTitle: (n: number): string => (n === 1 ? "Start with *this trip*" : "Start with *these two trips*"),
    seeTrip: "See the trip",
    activitiesEyebrow: "Activities",
    activitiesTitle: (hasExcursions: boolean): string =>
      hasExcursions ? "Choose your *activity*" : "Choose your *trek*",
    activitiesLede: (treks: number, excursions: number) => {
      const extra = excursions === 1 ? " and one excursion" : ` and ${count(excursions).toLowerCase()} excursions`;
      return `${count(treks)} treks and tours${excursions > 0 ? extra : ""} in the High Atlas.`;
    },
    includedEyebrow: "Included",
    includedTitle: "What *every trek* includes",
  },

  /** "What is included" rows of the home page (keys: INCLUDED in ../content.ts). */
  included: {
    guide: { title: "A mountain guide", text: "Every trek includes a local mountain guide." },
    transfers: {
      title: "Pick-up and return",
      text: "Transfers from and back to your accommodation in Marrakech are included.",
    },
    nights: {
      title: "Mules and nights",
      text: "Mules carry the luggage and the food. You sleep in village homes, gites, refuges, tents or, on the well-being week, a riad or hotel.",
    },
    meals: {
      title: "Meals",
      text: "Lunch every day, and on most treks dinner and breakfast too. Vegetarian meals on request.",
    },
  },

  conditions: {
    eyebrow: "Good to know",
    title: "Before *you come*",
    payment: {
      title: "Booking and payment",
      text: "A 30% advance four weeks before arrival, the other 70% in cash when you arrive. Euros, dollars, pounds or dirhams.",
    },
    bring: { title: "What to bring", text: "Comfortable clothes and walking shoes, sunglasses, a hat, sun cream and a camera." },
    food: { title: "Food", text: "Vegetarian meals on request." },
    pickup: {
      title: "Pick-up",
      text: "If your hotel cannot be reached by car, for example inside the medina, we meet you at the nearest car park.",
    },
  },

  footer: {
    eyebrow: "Ready when you are",
    title: "Start in *Ouirgane*",
    whatsapp: "Write on WhatsApp",
    phone: "Phone",
    email: "Email",
  },

  treks: {
    title: "Treks and tours",
    eyebrow: "Activities · Several days",
    lede: (n: number, range: string) => `${count(n)} journeys on foot in the High Atlas, ${range}.`,
    ledeFallback: "Journeys on foot of several days in the High Atlas.",
    filterLabel: "Filter by length",
    all: "All treks and tours",
  },

  excursions: {
    title: "Excursions",
    eyebrow: "Activities · No overnight stay",
    lede: "Trips with no overnight stay, around Ouirgane and in the High Atlas.",
    listTitle: "Out and back *the same day*",
  },

  /** Trek length groups (keys: TREK_GROUPS in ../content.ts). */
  trekGroups: {
    short: { label: "2 to 3 days", title: "Two and three days", intro: "A first taste of the valleys, or a quick push to the summit." },
    mid: { label: "4 to 6 days", title: "Four to six days", intro: "Time to leave the busy paths behind." },
    long: { label: "7 days or more", title: "Seven days or more", intro: "Long crossings, and a slower week in Ouirgane." },
  },

  activities: {
    groupLabel: "Show activities",
    all: "All",
    excursions: "Excursions",
    treks: "Treks and tours",
    excursion: "Excursion",
    trek: "Trek",
    details: "Details",
    book: "Book",
  },

  trip: {
    excursionList: "Excursions",
    trekList: "Treks and tours",
    excursionEyebrow: "Excursion",
    trekEyebrow: "Treks and tours",
    breadcrumb: "Breadcrumb",
    factsLabel: "Trip facts",
    length: "Length",
    level: "Level",
    start: "Start",
    book: "Book this trip",
    allExcursions: "All excursions",
    allTreks: "All treks and tours",
    see: "See the trip",
    planEyebrow: "Day by day",
    planTitle: "The plan, *day by day*",
    dayByDay: "Day by day",
    day: (n: number) => `Day ${n}`,
    /** One-day trips: the plan is a list of steps. */
    stepByStep: "Step by step",
    stepsTitle: "The plan, *step by step*",
    formulasEyebrow: "Options",
    formulasTitle: "Choose *your option*",
    formulasText: "Pick the one you prefer: it goes with your booking request.",
    extras: "Optional, on request",
    detailsEyebrow: "In detail",
    detailsTitle: "More about *this trip*",
    includedEyebrow: "Included",
    includedTitle: "What is *included*",
    whatIsIncluded: "What is included",
    included: "Included",
    notIncluded: "Not included",
    notIncludedInline: (items: string) => `Not included: ${items}.`,
    photosEyebrow: "Photos",
    photosTitle: "More *photos*",
    photoAlt: (title: string, n: number, total: number) => `${title}: photo ${n} of ${total}`,
  },

  /** Map and list of stops of a trip page. */
  journey: {
    eyebrow: "Map",
    title: "Explore *your journey*",
    dayFilter: "Choose a day",
    allDays: "Whole trip",
    loading: "Loading the map…",
    recentre: "Recentre the map",
    showOnMap: "Show on the map",
    startLink: "Starting point in Google Maps",
    illustrative: "Illustrative itinerary",
    illustrativeNote: "Only confirmed places and routes are drawn.",
    orientation: "For orientation only: do not use this map to navigate in the mountains.",
    noBasemap: "The background map is not available right now. The places and routes are still shown.",
    noMap: "The interactive map cannot be shown on this device. The sketch shows the places and routes.",
    sketch: "Sketch of the places and routes",
    roles: { start: "Start", end: "Finish" },
    modes: { car: "By car", walk: "On foot", horse: "On horseback" },
    pin: (numbers: string, name: string) => `Stop ${numbers}: ${name}`,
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
    eyebrow: "Booking",
    title: "Book a trip",
    lede: "Choose a few answers, then send us your request.",
  },

  notFound: {
    eyebrow: "Error 404",
    title: "Page *not found*",
    text: "This page does not exist or has moved.",
    back: "Back to the home page",
  },

  booking: {
    errors: {
      trip: "Please choose a trip.",
      formula: "Please choose an option.",
      date: "Please choose a date, today or later.",
      adults: (max: number) => `Please choose between 1 and ${max} adults.`,
      children: (max: number) => `Please choose between 0 and ${max} children.`,
      name: "Please write your name.",
      email: "Please write a valid email address.",
      phone: "Please write a phone number we can call (6 to 20 characters).",
      note: "Your message is too long (1,000 characters at most).",
    },
    tooMany: "You sent several requests in a short time. Please wait a few minutes, or send it on WhatsApp or by email.",
    failed: "Sorry, we could not send your request. Please try again, or send it on WhatsApp or by email.",
    offline: "Sorry, we could not send your request. Please check your connection and try again.",
    /** The message shown under the form and sent on WhatsApp or by email. */
    message: ({ adults, children, trip, formula, date, name, note }: BookingMessage) => {
      const total = adults + children;
      const who =
        children > 0
          ? `${total} people (${plural(adults, "adult", "adults")} and ${plural(children, "child", "children")})`
          : plural(total, "person", "people");
      return (
        `Hello, we are ${who} and we are interested in ${trip ? `"${trip}"` : "a trip"} from Ouirgane` +
        `${formula ? ` (option: ${formula})` : ""}. ` +
        (date ? `We would like to come on ${date}.` : "We have not fixed our dates yet.") +
        " Can you help us plan it?" +
        (name ? ` My name is ${name}.` : "") +
        (note ? `\n\n${note}` : "")
      );
    },
    subject: (trip?: string) => (trip ? `Booking request: ${trip}` : "Booking request"),
    thanks: (name: string) => (name ? `Thank you, ${name}` : "Thank you"),
    sentBooking: ["We have your booking request. Your reference is ", ". We will contact you by email or phone to confirm it."],
    sentQuestion: "We have your message. We will reply by email to help you plan your trip.",
    trip: "Which trip?",
    notSure: "I am not sure yet",
    formula: "Which option?",
    chooseFormula: "Choose an option",
    date: "When?",
    dateHint: "Not fixed yet? You can leave it empty.",
    adults: "Adults",
    children: "Children",
    fewerAdults: "Fewer adults",
    moreAdults: "More adults",
    fewerChildren: "Fewer children",
    moreChildren: "More children",
    name: "Your name",
    email: "Email",
    phone: "Phone",
    optional: " (optional)",
    note: "Anything else? (optional)",
    honeypot: "Leave this field empty",
    sending: "Sending…",
    sendBooking: "Send booking request",
    sendQuestion: "Send my question",
    yourMessage: "Your message",
    sendWhatsapp: "Send on WhatsApp",
    sendEmail: "Send by email",
    preferTalk: "Prefer to talk?",
    writeTo: "Write to",
    call: "Call",
  },
};

export type BookingMessage = {
  adults: number;
  children: number;
  /** Title of the chosen trip, if any. */
  trip?: string;
  /** Formula chosen for that trip, in the page's language. */
  formula?: string;
  /** Formatted date, if chosen. */
  date?: string;
  name: string;
  note: string;
};

export type Dictionary = typeof en;
