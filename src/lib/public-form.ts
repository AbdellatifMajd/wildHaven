import { AppError } from "./errors";
import { hit } from "./rate-limit";
import { HONEYPOT_FIELD } from "@/utils/honeypot";

/** Requests per visitor IP and form, per window. */
const LIMIT = 5;
const WINDOW_MS = 10 * 60_000;

const SITE_ORIGIN = (() => {
  try {
    return process.env.NEXT_PUBLIC_SITE_URL ? new URL(process.env.NEXT_PUBLIC_SITE_URL).origin : null;
  } catch {
    return null;
  }
})();

/** Visitor IP. Caddy replaces any X-Forwarded-For sent by the client, so the first value is the real one. */
const clientIp = (req: Request) =>
  req.headers.get("x-forwarded-for")?.split(",")[0].trim() || req.headers.get("x-real-ip") || "unknown";

/**
 * Anti-spam for the public forms (POST /api/bookings, /api/contact), without captcha:
 * - browsers send `Origin` on every POST: it must be the public site;
 * - the hidden honeypot field must stay empty;
 * - 5 requests per IP and form every 10 minutes.
 * Returns the body, for the route's Zod schema (which ignores the honeypot).
 */
export async function readPublicForm(req: Request, form: string): Promise<unknown> {
  if (SITE_ORIGIN && req.headers.get("origin") !== SITE_ORIGIN) {
    throw new AppError(403, "FORBIDDEN", "Origine refusée");
  }

  const body: unknown = await req.json();
  const trap = (body as Record<string, unknown> | null)?.[HONEYPOT_FIELD];
  if (typeof trap === "string" && trap.trim() !== "") {
    throw new AppError(400, "REJECTED", "Requête refusée");
  }

  const wait = hit(`${form}:${clientIp(req)}`, LIMIT, WINDOW_MS);
  if (wait > 0) {
    throw new AppError(429, "TOO_MANY_REQUESTS", `Trop de demandes. Réessayez dans ${Math.ceil(wait / 60)} min.`);
  }
  return body;
}
