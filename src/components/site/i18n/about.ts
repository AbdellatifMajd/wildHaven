import type { Locale } from "./config";
import { typeset } from "./typography";

/** Words of the page about the team. What is said of each person comes from the dashboard. */

const en = {
  title: "About *us*",
  searchTitle: "About us: the Wild Haven team, High Atlas, Morocco",
  team: "The *team*",
  /** `languages`: "Berber, Arabic and French". */
  speaks: (languages: string) => `Speaks ${languages}`,
  certifications: "Certifications",
  profiles: "Our official *pages*",
};

const fr: typeof en = typeset<typeof en>({
  title: "Qui *sommes-nous ?*",
  searchTitle: "Qui sommes-nous ? L'équipe de Wild Haven, Haut Atlas",
  team: "L'*équipe*",
  speaks: (languages) => `Parle ${languages}`,
  certifications: "Certifications",
  profiles: "Nos pages *officielles*",
});

const es: typeof en = {
  title: "Quiénes *somos*",
  searchTitle: "Quiénes somos: el equipo de Wild Haven, Alto Atlas",
  team: "El *equipo*",
  speaks: (languages) => `Habla ${languages}`,
  certifications: "Certificaciones",
  profiles: "Nuestras páginas *oficiales*",
};

const ABOUT: Record<Locale, typeof en> = { en, fr, es };

export const aboutWords = (locale: Locale) => ABOUT[locale];
