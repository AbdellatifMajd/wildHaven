import type { PrismaClient } from "@prisma/client";
import { toDate } from "@/modules/analytics/days";
import type { ContentLocale } from "@/modules/shared/content.schema";
import { namesOf } from "@/modules/shared/names";
import type { Tokens } from "./providers/adapter";
import type { SitePage } from "./tasks/rewrite";

export interface AssistantRepository {
  callsOf(day: string): Promise<number>;
  /** Counts `calls` more for that day, before they are made; false, and nothing counted, when they would go over `limit`. */
  reserve(day: string, calls: number, limit: number): Promise<boolean>;
  addTokens(day: string, tokens: Tokens): Promise<void>;
  /** Published pages, named in a language. */
  pages(locale: ContentLocale): Promise<SitePage[]>;
}

export class PrismaAssistantRepository implements AssistantRepository {
  constructor(private readonly db: PrismaClient) {}

  async callsOf(day: string) {
    return (await this.db.assistantUsage.findUnique({ where: { day: toDate(day) } }))?.calls ?? 0;
  }

  async reserve(day: string, calls: number, limit: number) {
    const date = toDate(day);
    await this.db.$executeRaw`INSERT IGNORE INTO AssistantUsage (day) VALUES (${date})`;
    // One statement: two requests at the same time cannot both take the last call.
    const changed = await this.db.$executeRaw`
      UPDATE AssistantUsage SET calls = calls + ${calls} WHERE day = ${date} AND calls + ${calls} <= ${limit}`;
    return changed === 1;
  }

  async addTokens(day: string, { input, output }: Tokens) {
    await this.db.assistantUsage.update({
      where: { day: toDate(day) },
      data: { inputTokens: { increment: input }, outputTokens: { increment: output } },
    });
  }

  async pages(locale: ContentLocale) {
    const [experiences, destinations, guides] = await Promise.all([
      this.db.experience.findMany({ where: { published: true }, select: { slug: true, type: true, title: true, translations: true } }),
      this.db.destination.findMany({ where: { published: true }, select: { slug: true, name: true, translations: true } }),
      this.db.blog.findMany({ where: { status: "PUBLISHED" }, select: { slug: true, title: true, translations: true } }),
    ]);
    return [
      ...experiences.map((trip) => ({
        address: `/${trip.type === "EXCURSION" ? "excursions" : "treks"}/${trip.slug}`,
        name: namesOf(trip)[locale],
      })),
      ...destinations.map((destination) => ({ address: `/destinations/${destination.slug}`, name: namesOf(destination)[locale] })),
      ...guides.map((guide) => ({ address: `/travel-guides/${guide.slug}`, name: namesOf(guide)[locale] })),
    ];
  }
}
