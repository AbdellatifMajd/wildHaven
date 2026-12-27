import { notFound } from "@/lib/errors";
import type { ExperienceRepository } from "./experience.repository";

export type ExperienceFinder = Pick<ExperienceRepository, "findById">;

export async function ensureExperience(
  finder: ExperienceFinder,
  id: string,
  { publishedOnly = false } = {},
) {
  const experience = await finder.findById(id);
  if (!experience || (publishedOnly && !experience.published)) throw notFound("Expérience");
  return experience;
}