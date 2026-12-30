import { after } from "next/server";
import { isFromSite } from "@/lib/public-form";
import { clientIp, hit } from "@/lib/rate-limit";
import { analyticsService, visitSchema } from "@/modules/analytics";

const MAX_BODY = 1_000;
const PER_MINUTE = 60;
/** Programs that run the script of a page: search engines, link previews, measuring tools. */
const ROBOT = /bot|crawl|spider|slurp|preview|headless|lighthouse|facebookexternalhit|monitor/i;

/** Signals of a browser whose owner does not want to be counted. */
const isRefusal = ({ headers }: Request) => headers.get("dnt") === "1" || headers.get("sec-gpc") === "1";

async function readVisit(req: Request) {
  const agent = req.headers.get("user-agent") ?? "";
  if (!isFromSite(req) || !agent || ROBOT.test(agent) || isRefusal(req)) return null;
  const ip = clientIp(req);
  if (hit(`visits:${ip}`, PER_MINUTE, 60_000) > 0) return null;

  const text = await req.text();
  if (text.length > MAX_BODY) return null;
  try {
    return { visit: visitSchema.parse(JSON.parse(text)), visitor: { ip, agent } };
  } catch {
    return null;
  }
}

/**
 * What a page of the site says about its visit (components/site/audience.tsx). Nobody reads the
 * answer: it is the same whether the visit counts or not, and does not wait for the database.
 */
export async function POST(req: Request) {
  const read = await readVisit(req);
  if (read) {
    after(() =>
      analyticsService.record(read.visit, read.visitor).catch((error) => console.error("Visit not counted:", error)),
    );
  }
  return new Response(null, { status: 204 });
}
