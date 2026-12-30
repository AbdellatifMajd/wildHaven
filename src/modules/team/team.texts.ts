import type { TextSpecs, TextsOf } from "@/modules/shared/text-fields";

/** Texts about a member of the team, in every language, with the limits of ./team.schema.ts. */
export const TEAM_TEXTS = {
  role: { kind: "line", max: 191 },
  bio: { kind: "text", max: 3000 },
  /** One per line, as written on the document. */
  certifications: { kind: "list", max: 1000 },
} as const satisfies TextSpecs;

export type TeamTextField = keyof typeof TEAM_TEXTS;
export type TeamTexts = TextsOf<typeof TEAM_TEXTS>;
