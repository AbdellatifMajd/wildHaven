import { useTranslation } from "react-i18next";
import type { ContentLocale } from "@/modules/shared/content.schema";
import { namesOf } from "@/modules/shared/names";
import { useGetBlogsQuery } from "@/store/api/blogs-api";
import { useGetDestinationsQuery } from "@/store/api/destinations-api";
import { useGetExperiencesQuery } from "@/store/api/experiences-api";
import { useGetSettingsQuery } from "@/store/api/settings-api";
import { useGetTeamQuery } from "@/store/api/team-api";
import { useGetTestimonialsQuery } from "@/store/api/testimonials-api";
import { normalizeSearch } from "@/utils/text";

export type SitePage = { path: string; kind: "page" | "trek" | "excursion" | "destination" | "guide"; title: string };

/**
 * Published pages that a text can link to, named in its language. The address has no language:
 * the site opens the page in the one of the visitor. As on the site, a list that has nothing to
 * show is not a page.
 */
export function useSitePages(locale: ContentLocale): SitePage[] {
  const { t } = useTranslation();
  const { data: experiences = [] } = useGetExperiencesQuery();
  const { data: destinations = [] } = useGetDestinationsQuery();
  const { data: guides = [] } = useGetBlogsQuery();
  const { data: reviews = [] } = useGetTestimonialsQuery();
  const { data: team = [] } = useGetTeamQuery();
  const { data: settings } = useGetSettingsQuery();

  const contents = [
    ...experiences
      .filter(({ published }) => published)
      .map((experience): SitePage => {
        const isExcursion = experience.type === "EXCURSION";
        return {
          path: `/${isExcursion ? "excursions" : "treks"}/${experience.slug}`,
          kind: isExcursion ? "excursion" : "trek",
          title: namesOf(experience)[locale],
        };
      }),
    ...destinations
      .filter(({ published }) => published)
      .map((place): SitePage => ({ path: `/destinations/${place.slug}`, kind: "destination", title: namesOf(place)[locale] })),
    ...guides
      .filter(({ status }) => status === "PUBLISHED")
      .map((guide): SitePage => ({ path: `/travel-guides/${guide.slug}`, kind: "guide", title: namesOf(guide)[locale] })),
  ];
  const has = (kind: SitePage["kind"]) => contents.some((page) => page.kind === kind);
  const isTeamOnline = team.some(({ published }) => published) || Object.values(settings?.about ?? {}).some(Boolean);
  const lists = [
    { name: "home", path: "/", isOnline: true },
    { name: "treks", path: "/treks", isOnline: true },
    { name: "excursions", path: "/excursions", isOnline: has("excursion") },
    { name: "destinations", path: "/destinations", isOnline: has("destination") },
    { name: "guides", path: "/travel-guides", isOnline: has("guide") },
    { name: "reviews", path: "/reviews", isOnline: reviews.some(({ status }) => status === "APPROVED") },
    { name: "about", path: "/about", isOnline: isTeamOnline },
    { name: "book", path: "/book", isOnline: true },
  ] as const;

  return [
    ...lists.filter(({ isOnline }) => isOnline).map(({ name, path }): SitePage => ({ path, kind: "page", title: t(`editor.link.fixed.${name}`) })),
    ...contents,
  ];
}

/** The pages whose title or address holds every word that was typed. */
export function findPages(pages: readonly SitePage[], typed: string) {
  const words = normalizeSearch(typed).split(/\s+/);
  return pages.filter(({ title, path }) => {
    const text = normalizeSearch(`${title} ${path}`);
    return words.every((word) => text.includes(word));
  });
}
