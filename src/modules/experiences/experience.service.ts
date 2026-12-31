import { AppError, invalidField, notFound } from "@/lib/errors";
import { forgetSlugs, formerTarget, freeSlug, nextSlug, rememberSlug } from "@/modules/shared/former-slugs";
import { checkVersion } from "@/modules/shared/version";
import { FORMER_EXCURSIONS } from "@/utils/former-pages";
import { toImageList, toStringList } from "@/utils/images";
import type { Experience } from "@prisma/client";
import type { ExperienceRepository } from "./experience.repository";
import type {
  CreateExperienceInput,
  UpdateExperienceInput,
  ExperienceFilters,
  ExperienceTranslations,
  PricingTier,
} from "./experience.schema";
import { areReadable, readTranslations, toStoredTranslations } from "./experience.translations";
import { DESCRIPTION_MIN, missingEssentials, type PublicationEssential, type Publishable } from "./publication";

/** Lowest price per person of the tiers, if there are any. */
const lowestPrice = (pricing?: PricingTier[]) =>
  pricing && pricing.length > 0 ? Math.min(...pricing.map((tier) => tier.price)) : undefined;

/**
 * Share image after an update. One that only repeats the cover (the default when a trip is
 * created) follows it; `undefined` leaves the stored one alone.
 */
function nextOgImage(current: Experience, { images, ogImage }: UpdateExperienceInput) {
  if (ogImage !== undefined || !images) return ogImage;
  const repeatsCover = current.ogImage === toImageList(current.images)[0];
  return repeatsCover ? (images[0] ?? null) : undefined;
}

/** A map cannot have a stop on a day that the trip does not have. */
function checkMapDays(days: number, map: UpdateExperienceInput["map"]) {
  if (map?.stops.some((stop) => stop.day > days)) {
    throw invalidField("map", `La carte contient une étape après le jour ${days}`);
  }
}

const ESSENTIAL_MESSAGES: Record<PublicationEssential, string> = {
  title: "Écrivez le nom en anglais avant de publier : c'est la langue de référence du site",
  description: `Écrivez une description en anglais (${DESCRIPTION_MIN} caractères au minimum) avant de publier`,
  images: "Ajoutez au moins une photo avant de publier",
};

/**
 * Refuses to publish an experience without its essentials, and to take them away from a
 * published one. A page that is already public without one of them can still be edited.
 */
function checkEssentials(next: Publishable & { published: boolean }, current?: Publishable & { published: boolean }) {
  if (!next.published) return;
  const known = current?.published ? missingEssentials(current) : [];
  const missing = missingEssentials(next).find((essential) => !known.includes(essential));
  if (missing) throw invalidField(missing, ESSENTIAL_MESSAGES[missing]);
}

/**
 * Whether it has never been published. Until v2 no date was recorded, and the rows of that time
 * received the one of their creation, drafts included: on a page that is not online, it says nothing.
 */
const isUnpublished = ({ published, publishedAt, createdAt }: Experience) =>
  !published && (!publishedAt || publishedAt.getTime() === createdAt.getTime());

/** The English name, or nothing when the column borrows the one of another language. */
const englishName = (title: string, translations?: ExperienceTranslations) => (translations?.nameFrom ? "" : title);

/** What GET /api/experiences leaves out: the prices are not shown on the site (owner's choice). */
const PRICES = ["pricing", "priceFrom", "childrenDiscount"] as const;
function withoutPrices(experience: Experience): Omit<Experience, (typeof PRICES)[number]> {
  const shown: Partial<Experience> = { ...experience };
  for (const field of PRICES) delete shown[field];
  return shown as Experience;
}

export class ExperienceService {
  constructor(private readonly experiences: ExperienceRepository) {}

  list(filters: ExperienceFilters) {
    return this.experiences.findAll(filters);
  }

  listPublished(type?: ExperienceFilters["type"]) {
    return this.experiences.findAll({ type, published: true });
  }

  async listForPublicApi(type?: ExperienceFilters["type"]) {
    return (await this.listPublished(type)).map(withoutPrices);
  }

  async findForPublicApi(slug: string) {
    return withoutPrices(await this.findPublishedBySlug(slug));
  }

  /** Published experiences with their maps, for the public pages. */
  listPublishedWithMaps() {
    return this.experiences.findPublishedWithMaps();
  }

  async findOrFail(id: string) {
    const experience = await this.experiences.findById(id);
    if (!experience) throw notFound("Expérience");
    return experience;
  }

  /** The experience as the dashboard edits it, with its map. */
  async findForEditing(id: string) {
    const experience = await this.experiences.findWithMap(id);
    if (!experience) throw notFound("Expérience");
    return experience;
  }

  async findPublishedBySlug(slug: string) {
    const experience = await this.experiences.findBySlug(slug);
    if (!experience?.published) throw notFound("Expérience");
    return experience;
  }

  async create(input: CreateExperienceInput) {
    const { days = 1, description = "", images = [], published = false } = input;
    checkMapDays(days, input.map);
    checkEssentials({ title: englishName(input.title, input.translations), description, images, published });
    if (input.slug) await this.checkSlug(input.slug);
    return this.experiences.create({
      ...input,
      translations: input.translations && toStoredTranslations(input.translations, input.itinerary?.length ?? 0),
      description,
      images,
      // The last of the lists: a new experience never takes the first place by itself.
      sortOrder: input.sortOrder ?? (await this.experiences.lastPlace()) + 10,
      type: input.type ?? (days > 1 ? "TOUR" : "EXCURSION"),
      // 0: no price recorded (prices are internal).
      priceFrom: lowestPrice(input.pricing) ?? input.priceFrom ?? 0,
      slug: input.slug ?? (await freeSlug(input.title, "experience", (slug) => this.isTaken(slug))),
      publishedAt: published ? new Date() : null,
    });
  }

  /** Whether an address leads, or once led, to another page than the experience `id`. */
  private async isTaken(slug: string, id?: string) {
    if (FORMER_EXCURSIONS.includes(slug)) return true;
    const [page, formerId] = await Promise.all([this.experiences.findBySlug(slug), formerTarget("experience", slug)]);
    return (!!page && page.id !== id) || (!!formerId && formerId !== id);
  }

  private async checkSlug(slug: string, id?: string) {
    if (await this.isTaken(slug, id)) {
      throw invalidField("slug", "Cette adresse mène déjà à une autre page du site. Choisissez-en une autre.");
    }
  }

  /** `updatedAt`: the version that the form was opened on. */
  async update(id: string, { updatedAt, ...input }: UpdateExperienceInput) {
    const current = await this.findOrFail(id);
    checkVersion(current, updatedAt);
    checkMapDays(input.days ?? current.days, input.map);
    const translations = readTranslations(current.translations);
    // A plan with another number of days changes which translations are complete. Texts that cannot be read stay as they are.
    const written = input.translations ?? (input.itinerary && areReadable(current.translations) ? translations : undefined);
    const images = toImageList(current.images);
    checkEssentials(
      {
        title: englishName(input.title ?? current.title, input.translations ?? translations),
        description: input.description ?? current.description,
        images: input.images ?? images,
        published: input.published ?? current.published,
      },
      { title: englishName(current.title, translations), description: current.description, images, published: current.published },
    );
    // A page published by a version of the site that did not record the date is older than this change.
    const publishedAt = current.publishedAt ?? (current.published ? current.createdAt : null);
    if (input.slug && input.slug !== current.slug) await this.checkSlug(input.slug, id);
    const slug = await nextSlug(
      { slug: current.slug, name: current.title, publishedAt },
      { slug: input.slug, name: input.title },
      (name) => freeSlug(name, "experience", (free) => this.isTaken(free, id)),
    );
    const changes = {
      ...input,
      translations: written && toStoredTranslations(written, (input.itinerary ?? toStringList(current.itinerary)).length),
      slug,
      priceFrom: lowestPrice(input.pricing) ?? input.priceFrom,
      ogImage: nextOgImage(current, input),
      // The latest published comes first on the home page: hiding a page for a while does not change its date.
      publishedAt: input.published && isUnpublished(current) ? new Date() : (publishedAt ?? undefined),
    };
    const updated = await this.experiences.update(id, changes, updatedAt);
    if (publishedAt && updated.slug !== current.slug) {
      await rememberSlug("experience", current.slug, id, updated.slug);
    }
    return updated;
  }

  /** Its personal links go away with it, unless one brought a review. The database refuses a trip that has bookings. */
  async delete(id: string) {
    await this.findOrFail(id);
    if (!(await this.experiences.delete(id))) {
      throw new AppError(409, "IN_USE", "Un avis a été écrit avec un lien personnel de cette expérience");
    }
    await forgetSlugs("experience", id);
  }
}