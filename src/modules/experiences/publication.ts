/**
 * What an experience needs before visitors can see it. The dashboard shows it in its last step
 * and the service applies it: the rule is the same on both sides. Everything else is advice
 * (src/components/experiences) and never blocks.
 */
export const PUBLICATION_ESSENTIALS = ["title", "description", "images"] as const;
export type PublicationEssential = (typeof PUBLICATION_ESSENTIALS)[number];

/** The reference texts (English) and the photos. */
export type Publishable = { title: string; description: string; images: readonly unknown[] };

export const TITLE_MIN = 3;
export const DESCRIPTION_MIN = 10;

const IS_READY: Record<PublicationEssential, (experience: Publishable) => boolean> = {
  title: ({ title }) => title.trim().length >= TITLE_MIN,
  description: ({ description }) => description.trim().length >= DESCRIPTION_MIN,
  images: ({ images }) => images.length > 0,
};

export const missingEssentials = (experience: Publishable) =>
  PUBLICATION_ESSENTIALS.filter((essential) => !IS_READY[essential](experience));
