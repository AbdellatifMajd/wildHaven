import type { PrismaClient } from "@prisma/client";
import { namesOf, type Names } from "@/modules/shared/names";
import { addDays, dayOf, toDate, toDay } from "./days";
import type { AnalyticsEvent } from "./analytics.schema";

export type Counter = { event: AnalyticsEvent; subject: string; country: string };

export type DayTotal = { day: string; event: string; count: number };
export type SubjectTotal = { subject: string; event: string; count: number };
export type BookingRequest = { day: string; experienceId: string };
export type PageName = { id: string; names: Names };
export type PageNames = { experiences: PageName[]; destinations: PageName[]; guides: PageName[] };

export interface AnalyticsRepository {
  /** Random key of the day, created by the first visit. */
  saltOf(day: string): Promise<string>;
  /** How many things were counted that day. */
  seenCount(day: string): Promise<number>;
  /** False when it was already there. */
  addSeen(day: string, hash: string): Promise<boolean>;
  add(day: string, counter: Counter): Promise<void>;
  /** Deletes what is technical before `day` and the totals before `oldest`. */
  deleteBefore(day: string, oldest: string): Promise<void>;

  firstDay(): Promise<string | null>;
  totalsByDay(from: string, to: string): Promise<DayTotal[]>;
  totalsBySubject(from: string, to: string): Promise<SubjectTotal[]>;
  visitorsByCountry(from: string, to: string): Promise<{ country: string; count: number }[]>;
  requests(from: string, to: string): Promise<BookingRequest[]>;
  names(ids: string[]): Promise<PageNames>;
}

const between = (from: string, to: string) => ({ gte: toDate(from), lte: toDate(to) });

export class PrismaAnalyticsRepository implements AnalyticsRepository {
  constructor(private readonly db: PrismaClient) {}

  async saltOf(day: string) {
    const date = toDate(day);
    const salt = Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString("hex");
    // Two first visits at the same time: the key of the first one stays.
    await this.db.$executeRaw`INSERT IGNORE INTO AnalyticsSalt (day, salt) VALUES (${date}, ${salt})`;
    return (await this.db.analyticsSalt.findUniqueOrThrow({ where: { day: date } })).salt;
  }

  seenCount(day: string) {
    return this.db.analyticsSeen.count({ where: { day: toDate(day) } });
  }

  async addSeen(day: string, hash: string) {
    return (await this.db.$executeRaw`INSERT IGNORE INTO AnalyticsSeen (day, hash) VALUES (${toDate(day)}, ${hash})`) === 1;
  }

  // Not prisma.upsert(): it reads, then writes, and two visits at the same time would fail.
  async add(day: string, { event, subject, country }: Counter) {
    await this.db.$executeRaw`
      INSERT INTO AnalyticsCount (day, event, subject, country, count)
      VALUES (${toDate(day)}, ${event}, ${subject}, ${country}, 1)
      ON DUPLICATE KEY UPDATE count = count + 1`;
  }

  async deleteBefore(day: string, oldest: string) {
    const before = { day: { lt: toDate(day) } };
    await this.db.analyticsSeen.deleteMany({ where: before });
    await this.db.analyticsSalt.deleteMany({ where: before });
    await this.db.analyticsCount.deleteMany({ where: { day: { lt: toDate(oldest) } } });
  }

  async firstDay() {
    const first = await this.db.analyticsCount.findFirst({ orderBy: { day: "asc" }, select: { day: true } });
    return first && toDay(first.day);
  }

  async totalsByDay(from: string, to: string) {
    const rows = await this.db.analyticsCount.groupBy({
      by: ["day", "event"],
      where: { day: between(from, to) },
      _sum: { count: true },
    });
    return rows.map(({ day, event, _sum }) => ({ day: toDay(day), event, count: _sum.count ?? 0 }));
  }

  async totalsBySubject(from: string, to: string) {
    const rows = await this.db.analyticsCount.groupBy({
      by: ["subject", "event"],
      where: { day: between(from, to), subject: { not: "" } },
      _sum: { count: true },
    });
    return rows.map(({ subject, event, _sum }) => ({ subject, event, count: _sum.count ?? 0 }));
  }

  async visitorsByCountry(from: string, to: string) {
    const rows = await this.db.analyticsCount.groupBy({
      by: ["country"],
      where: { day: between(from, to), event: "visit" satisfies AnalyticsEvent },
      _sum: { count: true },
    });
    return rows.map(({ country, _sum }) => ({ country, count: _sum.count ?? 0 }));
  }

  async requests(from: string, to: string) {
    const rows = await this.db.booking.findMany({
      // The clock of Morocco is ahead of UTC: a day starts before midnight UTC.
      where: { createdAt: { gte: toDate(addDays(from, -1)), lt: toDate(addDays(to, 1)) } },
      select: { createdAt: true, experienceId: true },
    });
    return rows
      .map(({ createdAt, experienceId }) => ({ day: dayOf(createdAt), experienceId }))
      .filter(({ day }) => day >= from && day <= to);
  }

  async names(ids: string[]) {
    const where = { id: { in: ids } };
    const [experiences, destinations, guides] = await Promise.all([
      this.db.experience.findMany({ where, select: { id: true, title: true, translations: true } }),
      this.db.destination.findMany({ where, select: { id: true, name: true, translations: true } }),
      this.db.blog.findMany({ where, select: { id: true, title: true, translations: true } }),
    ]);
    const toPages = (pages: (Parameters<typeof namesOf>[0] & { id: string })[]) => pages.map((page) => ({ id: page.id, names: namesOf(page) }));
    return { experiences: toPages(experiences), destinations: toPages(destinations), guides: toPages(guides) };
  }
}
