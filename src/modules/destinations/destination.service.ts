import { notFound } from "@/lib/errors";
import type { deleteUploads } from "@/lib/storage";
import { newPlaces } from "@/modules/shared/order";
import { checkVersion } from "@/modules/shared/version";
import { toImageList } from "@/utils/images";
import type { DestinationRepository } from "./destination.repository";
import { destinationNeeds, type DestinationNeed } from "./destination.rules";
import type { CreateDestinationInput, UpdateDestinationInput } from "./destination.schema";
import { DESTINATION_TEXTS } from "./destination.texts";
import { checkNeeds, PageAddresses, withCleanHtml, type FormerSlugs } from "./page-service";
import { readTexts } from "./page-texts";

const NEED_MESSAGES: Record<DestinationNeed, string> = {
  name: "Écrivez le nom en anglais avant de publier : c'est la langue de référence du site",
  description: "Écrivez la description en anglais avant de publier : c'est la langue de référence du site",
  images: "Ajoutez au moins une photo avant de publier",
};

const needsOf = (destination: { images?: unknown }) =>
  destinationNeeds(readTexts(DESTINATION_TEXTS, "name", destination).en, toImageList(destination.images));

export class DestinationService {
  private readonly addresses: PageAddresses;

  constructor(
    private readonly destinations: DestinationRepository,
    former: FormerSlugs,
    private readonly deletePhotos: typeof deleteUploads,
  ) {
    this.addresses = new PageAddresses("destination", (slug) => destinations.findBySlug(slug), former);
  }

  /** What the site shows. */
  listPublished() {
    return this.destinations.findPublished();
  }

  /** Every destination, drafts included, in the order of the site. */
  list() {
    return this.destinations.findAll();
  }

  async findOrFail(id: string) {
    const destination = await this.destinations.findById(id);
    if (!destination) throw notFound("Destination");
    return destination;
  }

  async create(input: CreateDestinationInput) {
    const { description = "", images = [], ...content } = withCleanHtml(input, "description");
    const destination = { ...content, description, images };
    if (input.published) checkNeeds(needsOf(destination), [], NEED_MESSAGES);
    return this.destinations.create({
      ...destination,
      slug: await this.addresses.first(input.name, input.slug),
      // The last of the list: a new page never takes the first place by itself.
      sortOrder: (await this.destinations.lastPlace()) + 10,
      publishedAt: input.published ? new Date() : null,
    });
  }

  /** `updatedAt`: the version that the form was opened on. */
  async update(id: string, { updatedAt, ...input }: UpdateDestinationInput) {
    const current = await this.findOrFail(id);
    checkVersion(current, updatedAt);
    const changes = withCleanHtml(input, "description");
    if (changes.published ?? current.published) {
      checkNeeds(needsOf({ ...current, ...changes }), current.published ? needsOf(current) : [], NEED_MESSAGES);
    }
    const slug = await this.addresses.next(current, changes);
    const publishedAt = current.publishedAt ?? (changes.published ? new Date() : undefined);
    const updated = await this.destinations.update(id, { ...changes, slug, publishedAt }, updatedAt);
    await this.addresses.keep(current, updated.slug);
    const kept = toImageList(updated.images);
    await this.deletePhotos(toImageList(current.images).filter((url) => !kept.includes(url)));
    return updated;
  }

  async reorder(ids: readonly string[]) {
    const places = newPlaces(await this.destinations.findAll(), ids);
    if (places.length > 0) await this.destinations.setPlaces(places);
  }

  /** Its experiences and its travel guides stay: the dashboard says it before. */
  async delete(id: string) {
    const { images } = await this.findOrFail(id);
    await this.destinations.delete(id);
    await this.addresses.forget(id);
    await this.deletePhotos(toImageList(images));
  }
}
