import { createHmac } from "node:crypto";
import { SECTIONS, type pageId, type Section } from "@/modules/shared/addresses";
import type { AnalyticsEvent, AnalyticsReport, Period, VisitInput } from "./analytics.schema";
import type { AnalyticsRepository, Counter } from "./analytics.repository";
import { addDays, dayOf } from "./days";
import { buildReport, previousStart } from "./report";
import { countryOfTimeZone } from "./time-zone-country";

/** Who sent the visit: used for the code of the day, then forgotten. */
export type Visitor = { ip: string; agent: string };

/** The same visitor has another code on another site. */
const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "";

/** 25 months. Told on /privacy. */
const KEPT_DAYS = 761;
/** Far above a real day: false visits sent by a program cannot fill the disk. */
const MAX_PER_DAY = 50_000;

const VIEWS = {
  experience: "view_experience",
  destination: "view_destination",
  guide: "view_travel_guide",
} as const satisfies Record<string, AnalyticsEvent>;

const CONTENT_PAGE = /^(?:\/(?:fr|es))?\/(treks|excursions|destinations|travel-guides)\/([a-z0-9-]+)\/?$/;

/** Key of the day and number of things counted, kept in memory: one read of the database a day. */
type Today = { day: string; salt: string; seen: number };

export class AnalyticsService {
  private current: { day: string; opening: Promise<Today> } | null = null;

  constructor(
    private readonly repository: AnalyticsRepository,
    private readonly findPage: typeof pageId,
  ) {}

  /** Counts what a visitor did, once a day and per page. */
  async record({ type, path, trip, zone }: VisitInput, visitor: Visitor, now = new Date()) {
    const [, section, slug] = CONTENT_PAGE.exec(path) ?? [];
    const kind = section ? SECTIONS[section as Section] : null;
    const subject = kind ? await this.findPage(kind, slug) : trip ? await this.findPage("experience", trip) : null;

    if (type === "whatsapp") return this.count({ event: "click_whatsapp", subject: subject ?? "", country: "" }, visitor, now);
    if (type === "booking") return this.count({ event: "begin_booking", subject: subject ?? "", country: "" }, visitor, now);

    // The country goes with the visit of the site only: next to a page, it could point at somebody.
    await this.count({ event: "visit", subject: "", country: countryOfTimeZone(zone) }, visitor, now);
    if (kind && subject) await this.count({ event: VIEWS[kind], subject, country: "" }, visitor, now);
  }

  private async count(counter: Counter, { ip, agent }: Visitor, now: Date) {
    const today = await this.openDay(dayOf(now));
    if (today.seen >= MAX_PER_DAY) return;
    // The event and the subject are in the code: two codes of the same visitor cannot be linked.
    const hash = createHmac("sha256", today.salt)
      .update([SITE, ip, agent, counter.event, counter.subject].join("\n"))
      .digest("hex");
    if (!(await this.repository.addSeen(today.day, hash))) return;
    today.seen += 1;
    await this.repository.add(today.day, counter);
  }

  private openDay(day: string) {
    if (this.current?.day === day) return this.current.opening;
    const opening = this.open(day);
    this.current = { day, opening };
    // Without a database: tried again at the next visit.
    opening.catch(() => (this.current = null));
    return opening;
  }

  private async open(day: string): Promise<Today> {
    await this.deleteOld(day);
    const [salt, seen] = await Promise.all([this.repository.saltOf(day), this.repository.seenCount(day)]);
    return { day, salt, seen };
  }

  /** The codes and the key of a day are deleted the next day, whether a visit comes or not (src/instrumentation.ts). */
  deleteOld(day = dayOf(new Date())) {
    return this.repository.deleteBefore(day, addDays(day, -KEPT_DAYS));
  }

  async report(period: Period, today = dayOf(new Date())): Promise<AnalyticsReport> {
    const from = addDays(today, 1 - period);
    const previous = previousStart(today, period);
    const [since, byDay, requests, bySubject, byCountry] = await Promise.all([
      this.repository.firstDay(),
      this.repository.totalsByDay(previous, today),
      this.repository.requests(previous, today),
      this.repository.totalsBySubject(from, today),
      this.repository.visitorsByCountry(from, today),
    ]);
    const ids = new Set([...bySubject.map((row) => row.subject), ...requests.map((request) => request.experienceId)]);
    const names = await this.repository.names([...ids]);
    return buildReport({ period, today, since, byDay, requests, bySubject, byCountry, names });
  }
}
