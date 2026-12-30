import { typeset } from "@/components/site/i18n/typography";
import frAuth from "./locales/fr/auth.json";
import frBlogs from "./locales/fr/blogs.json";
import frBookings from "./locales/fr/bookings.json";
import frCommon from "./locales/fr/common.json";
import frContent from "./locales/fr/content.json";
import frPreview from "./locales/fr/preview.json";
import frRoute from "./locales/fr/route.json";
import frContactMessages from "./locales/fr/contactMessages.json";
import frExperiences from "./locales/fr/experiences.json";
import frOverview from "./locales/fr/overview.json";
import frTestimonials from "./locales/fr/testimonials.json";
import frSettings from "./locales/fr/settings.json";
import frDestinations from "./locales/fr/destinations.json";
import frTeam from "./locales/fr/team.json";
import frAnalytics from "./locales/fr/analytics.json";
import frAssistant from "./locales/fr/assistant.json";
import frUsers from "./locales/fr/users.json";
import enAuth from "./locales/en/auth.json";
import enBlogs from "./locales/en/blogs.json";
import enBookings from "./locales/en/bookings.json";
import enCommon from "./locales/en/common.json";
import enContent from "./locales/en/content.json";
import enPreview from "./locales/en/preview.json";
import enRoute from "./locales/en/route.json";
import enContactMessages from "./locales/en/contactMessages.json";
import enExperiences from "./locales/en/experiences.json";
import enOverview from "./locales/en/overview.json";
import enTestimonials from "./locales/en/testimonials.json";
import enSettings from "./locales/en/settings.json";
import enDestinations from "./locales/en/destinations.json";
import enTeam from "./locales/en/team.json";
import enAnalytics from "./locales/en/analytics.json";
import enAssistant from "./locales/en/assistant.json";
import enUsers from "./locales/en/users.json";

const fr = {
  common: frCommon,
  content: frContent,
  preview: frPreview,
  route: frRoute,
  auth: frAuth,
  overview: frOverview,
  experiences: frExperiences,
  blogs: frBlogs,
  bookings: frBookings,
  testimonials: frTestimonials,
  contactMessages: frContactMessages,
  users: frUsers,
  settings: frSettings,
  destinations: frDestinations,
  team: frTeam,
  analytics: frAnalytics,
  assistant: frAssistant,
};

// `satisfies` makes the build fail if an English key is missing.
const en = {
  common: enCommon,
  content: enContent,
  preview: enPreview,
  route: enRoute,
  auth: enAuth,
  overview: enOverview,
  experiences: enExperiences,
  blogs: enBlogs,
  bookings: enBookings,
  testimonials: enTestimonials,
  contactMessages: enContactMessages,
  users: enUsers,
  settings: enSettings,
  destinations: enDestinations,
  team: enTeam,
  analytics: enAnalytics,
  assistant: enAssistant,
} satisfies typeof fr;

export const resources = { fr: typeset(fr), en };
export type AppResources = typeof fr;
export const NAMESPACES = Object.keys(fr) as (keyof AppResources)[];
