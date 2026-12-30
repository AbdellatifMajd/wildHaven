import { getDictionary } from "@/components/site/i18n";
import { useGetExperiencesQuery } from "@/store/api/experiences-api";
import type { ExperienceDTO } from "@/types/entities";

const NONE: ExperienceDTO[] = [];
const DICTIONARY = getDictionary("en");

/** The experiences ticked in the form, whole, in the order of the site. */
export function useChosenExperiences(ids: readonly string[]) {
  const { data = NONE } = useGetExperiencesQuery();
  return data.filter(({ id }) => ids.includes(id));
}

/** What the writing assistant may say of them, in English: "Trek: Ascent of Mount Toubkal, 4 days". */
export const experienceFacts = (experiences: readonly ExperienceDTO[]) =>
  experiences.map(({ type, title, days }) => (type === "EXCURSION" ? `Day excursion: ${title}` : `Trek: ${title}, ${DICTIONARY.days(days)}`));
