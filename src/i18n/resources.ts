import frAuth from "./locales/fr/auth.json";
import frBlogs from "./locales/fr/blogs.json";
import frBookings from "./locales/fr/bookings.json";
import frCommon from "./locales/fr/common.json";
import frContactMessages from "./locales/fr/contactMessages.json";
import frExperiences from "./locales/fr/experiences.json";
import frOverview from "./locales/fr/overview.json";
import frTestimonials from "./locales/fr/testimonials.json";
import frSettings from "./locales/fr/settings.json";
import frUsers from "./locales/fr/users.json";
import enAuth from "./locales/en/auth.json";
import enBlogs from "./locales/en/blogs.json";
import enBookings from "./locales/en/bookings.json";
import enCommon from "./locales/en/common.json";
import enContactMessages from "./locales/en/contactMessages.json";
import enExperiences from "./locales/en/experiences.json";
import enOverview from "./locales/en/overview.json";
import enTestimonials from "./locales/en/testimonials.json";
import enSettings from "./locales/en/settings.json";
import enUsers from "./locales/en/users.json";

const fr = {
  common: frCommon,
  auth: frAuth,
  overview: frOverview,
  experiences: frExperiences,
  blogs: frBlogs,
  bookings: frBookings,
  testimonials: frTestimonials,
  contactMessages: frContactMessages,
  users: frUsers,
  settings: frSettings,
};

// `satisfies` makes the build fail if an English key is missing.
const en = {
  common: enCommon,
  auth: enAuth,
  overview: enOverview,
  experiences: enExperiences,
  blogs: enBlogs,
  bookings: enBookings,
  testimonials: enTestimonials,
  contactMessages: enContactMessages,
  users: enUsers,
  settings: enSettings,
} satisfies typeof fr;

export const resources = { fr, en };
export type AppResources = typeof fr;
export const NAMESPACES = Object.keys(fr) as (keyof AppResources)[];
