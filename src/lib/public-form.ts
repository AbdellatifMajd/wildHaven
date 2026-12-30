import { AppError } from "./errors";
import { limitVisitor } from "./rate-limit";
import { HONEYPOT_FIELD } from "@/utils/honeypot";

/** Requests per visitor IP and form, per window. */
const LIMIT = 5;
const WINDOW_MS = 10 * 60_000;
/** Characters: far more than the longest valid form. */
const MAX_BODY = 20_000;

const SITE_ORIGIN = (() => {
  try {
    return process.env.NEXT_PUBLIC_SITE_URL ? new URL(process.env.NEXT_PUBLIC_SITE_URL).origin : null;
  } catch {
    return null;
  }
})();

/** Browsers send `Origin` on every POST: it must be the public site or, when its address is not set, the host asked for. */
export function isFromSite(req: Request) {
  const origin = req.headers.get("origin");
  if (SITE_ORIGIN) return origin === SITE_ORIGIN;
  return origin !== null && URL.canParse(origin) && new URL(origin).host === req.headers.get("host");
}

/**
 * Anti-spam for the public forms (POST /api/bookings, /api/contact), without captcha:
 * - the request must come from a page of the site;
 * - the hidden honeypot field must stay empty;
 * - 5 requests per IP and form every 10 minutes.
 * Returns the body, for the route's Zod schema (which ignores the honeypot).
 */
export async function readPublicForm(req: Request, form: string): Promise<unknown> {
  if (!isFromSite(req)) throw new AppError(403, "FORBIDDEN", "Origine refusée");

  // Before the body is read: a refused visitor costs nothing.
  limitVisitor(req, form, LIMIT, WINDOW_MS);
  const text = await req.text();
  if (text.length > MAX_BODY) throw new AppError(413, "TOO_LARGE", "Demande trop volumineuse");

  // Half an emoji becomes "\ufffd": the database would refuse the whole request.
  const body: unknown = JSON.parse(text, (_key, value: unknown) => (typeof value === "string" ? value.toWellFormed() : value));
  const trap = (body as Record<string, unknown> | null)?.[HONEYPOT_FIELD];
  if (trap !== undefined && trap !== null && trap !== "") throw new AppError(400, "REJECTED", "Requête refusée");
  return body;
}
