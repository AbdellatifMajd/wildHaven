/**
 * Fixed texts of the public site (moved from the static site's build.py).
 * Trips and contact details come from the database (see ./data.ts).
 * Owner's rule: do not invent trips, prices or facts.
 */

export const BRAND = "Wild Heaven";

export const NAV = [
  { href: "/#activities", label: "Activities" },
  { href: "/excursions", label: "Day excursions" },
  { href: "/treks", label: "Treks and tours" },
] as const;

/** Labels of the difficulty meter (index = level, 0 = not shown). */
export const LEVELS = ["", "Easy", "Gentle climbs", "A full mountain effort", "Demanding"] as const;

export const EXCURSION_SCHEDULE = "Departure 09:00 from your accommodation in Marrakech, back at 17:00.";
export const CHILDREN_DISCOUNT = "Under 6 free. Ages 6 to 12 half price.";
export const NOT_INCLUDED = {
  excursion: "personal expenses",
  trek: "personal expenses, soft drinks",
} as const;

export const CONDITIONS = [
  {
    title: "Booking and payment",
    text: "A 30% advance four weeks before arrival, the other 70% in cash when you arrive. Euros, dollars, pounds or dirhams.",
  },
  { title: "What to bring", text: "Comfortable clothes and walking shoes, sunglasses, a hat, sun cream and a camera." },
  { title: "Food", text: "Vegetarian meals on request." },
  {
    title: "Pick-up",
    text: "If your hotel cannot be reached by car, for example inside the medina, we meet you at the nearest car park.",
  },
] as const;

export type SitePhoto = { src: string; alt: string; position?: string };

const photo = (name: string, alt: string, position?: string): SitePhoto => ({
  src: `/images/photos/${name}`,
  alt,
  position,
});

export const HOME_SLIDES = [
  { ...photo("discover-villages-of-toubkal.jpg", "A walker on the path above a stone village", "35% 50%"), caption: "Village paths below Toubkal" },
  { ...photo("ouirgane-trekking.jpg", "A line of walkers crossing a rocky valley", "35% 60%"), caption: "Trekking from Ouirgane" },
  {
    ...photo("hiking-ascent-mount-toubkal-04.jpg", "A wide rocky valley with autumn trees under a blue sky", "50% 50%"),
    caption: "A valley on the way to Toubkal",
  },
  {
    ...photo("biking-from-ouirgane-valley-to-marigha.jpg", "A mountain biker above terraces and a Berber village", "65% 60%"),
    caption: "By bike to Marigha",
  },
] as const;

export const HOME_GALLERY = [
  photo("hiking-ascent-mount-toubkal-01.jpg", "A mountain refuge with tents below rocky peaks"),
  photo("hiking-ascent-mount-toubkal-05.jpg", "Walkers on a stony path above a valley"),
  photo("hiking-ascent-mount-toubkal-03.jpg", "A group sharing a tagine indoors"),
  photo("hiking-ascent-mount-toubkal-02.jpg", "A group having lunch at an outdoor table"),
] as const;

export const HOME_INTRO =
  "Treks, excursions and tours that start in Ouirgane, a Berber village about 60 km south of Marrakech at the gate of Toubkal National Park.";

export const PAGE_HEROES = {
  excursions: photo("atlas-landscape-with-mule-ride-in-mountain.jpg", "The green Ouirgane Valley seen from above", "55% 60%"),
  treks: photo("ouirgane-trekking.jpg", "A line of walkers crossing a rocky valley", "45% 60%"),
  book: photo("mount-toubkal-trek.jpg", "Three walkers resting above the mountain ranges", "40% 50%"),
} as const;

/** Trek length groups of the "Treks and tours" page. */
export const TREK_GROUPS = [
  { key: "short", label: "2 to 3 days", title: "Two and three days", intro: "A first taste of the valleys, or a quick push to the summit.", match: (d: number) => d <= 3 },
  { key: "mid", label: "4 to 6 days", title: "Four to six days", intro: "Time to leave the busy paths behind.", match: (d: number) => d >= 4 && d <= 6 },
  // Was "7 to 8 days": open-ended now that trips can be added from the dashboard.
  { key: "long", label: "7 days or more", title: "Seven days or more", intro: "Long crossings, and a slower week in Ouirgane.", match: (d: number) => d >= 7 },
] as const;

export const WHATSAPP_HELLO = "Hello, I would like to ask about a trip from Ouirgane.";

/** Photo strip under the home "about" block (the middle one is shown larger). */
export const HOME_STRIP = [
  photo("hiking-ascent-mount-toubkal-05.jpg", "Walkers on a stony path above a valley"),
  photo("walking-ouirgane-day-trip-with-mules.jpg", "Walkers and children riding mules on a mountain track", "60% 70%"),
  photo("azzaden-valley-in-the-atlas-mountains.jpg", "Villages and a track in the Azzaden Valley"),
  photo("marigha-salt-mines-ouirgane-valley.jpg", "Salt pans and red earth at Marigha", "50% 70%"),
  photo("hiking-ascent-mount-toubkal-03.jpg", "A group sharing a tagine indoors"),
] as const;

/**
 * "What is included" rows of the home page. Every line is taken from the trips'
 * own "included" texts and itineraries (see the data migration): keep them true.
 */
export const INCLUDED = [
  {
    title: "A mountain guide",
    text: "Every trip includes a mountain guide, on day excursions and on treks.",
    photo: photo("hiking-ascent-to-mount-of-toubkal.jpg", "Walkers on the rocky summit ridge", "35% 40%"),
  },
  {
    title: "Pick-up and return",
    text: "Transfers from and back to your accommodation are included. Day excursions leave Marrakech at 09:00 and are back at 17:00.",
    photo: photo("atlas-landscape-with-mule-ride-in-mountain.jpg", "The green Ouirgane Valley seen from above"),
  },
  {
    title: "Mules and nights",
    text: "On treks, mules carry the luggage and the food. You sleep in village homes, gites, refuges or tents.",
    photo: photo("hiking-ascent-mount-toubkal-01.jpg", "A mountain refuge with tents below rocky peaks"),
  },
  {
    title: "Meals",
    text: "Lunch on every trip, and dinner and breakfast on treks. Vegetarian meals on request.",
    photo: photo("berber-experience-cooking-class.jpg", "Tagines and small dishes laid on a round table"),
  },
] as const;
