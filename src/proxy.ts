import { NextResponse, type NextRequest } from "next/server";
import { verifyToken } from "@/lib/auth/jwt";
import { readToken } from "@/lib/auth/cookie";
import { DEFAULT_LOCALE, isLocale, localePath } from "@/components/site/i18n/config";
import { withSecurityHeaders } from "@/lib/security-headers";
import { currentPath, HAS_CONTENT, isListPath, type Section } from "@/modules/shared/addresses";

/**
 * One app, two hosts:
 * - the public site on NEXT_PUBLIC_SITE_URL (e.g. https://wildhaven.ma);
 * - the dashboard on ADMIN_URL (e.g. https://admin.wildhaven.ma): /admin/*, /login
 *   and the admin/auth APIs. Its `/` redirects to /admin.
 * Without ADMIN_URL (local development), every path is served on every host.
 *
 * Public pages live in app/(site)/[lang]: /fr/… and /es/… are served as they are,
 * English has no prefix (/treks is rewritten to /en/treks) and /en/… redirects to it.
 */
const originOf = (value: string | undefined) => {
  try {
    return value ? new URL(value).origin : null;
  } catch {
    return null;
  }
};

const ADMIN_ORIGIN = originOf(process.env.ADMIN_URL);
const SITE_ORIGIN = originOf(process.env.NEXT_PUBLIC_SITE_URL);

const isDashboardPage = (path: string) =>
  path === "/admin" || path.startsWith("/admin/") || path === "/login";
const isAdminApi = (path: string) => path.startsWith("/api/admin/") || path.startsWith("/api/auth/");

const errorResponse = (status: number, code: string, message: string) =>
  NextResponse.json({ error: { code, message } }, { status });

/** Host the browser asked for (behind a reverse proxy, the forwarded one). */
const requestHost = (req: NextRequest) =>
  (req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? "").split(",")[0].trim().toLowerCase();

const redirectTo = (origin: string, req: NextRequest, pathname = req.nextUrl.pathname, status = 308) =>
  NextResponse.redirect(new URL(`${pathname}${req.nextUrl.search}`, origin), status);

/** Pages of the public site: everything but the dashboard, the APIs and Next.js's own paths (dev tools, HMR). */
const isSitePage = (path: string) =>
  !isDashboardPage(path) &&
  path !== "/api" &&
  !path.startsWith("/api/") &&
  !path.startsWith("/_next/") &&
  !path.startsWith("/__next");

/** "fr" for /fr/treks, null for /treks or /fresh. */
function localePrefix(path: string) {
  const segment = /^\/([a-z]{2})(?=\/|$)/.exec(path)?.[1];
  return isLocale(segment) ? segment : null;
}

/** Pages written in the dashboard, without the language prefix. */
const CONTENT_PAGE = /^\/(treks|excursions|destinations|travel-guides)\/([^/]+)$/;

/**
 * Where a page of the site really is: `path` itself, another path when it was renamed, or null when
 * there is none. With Cache Components a page may send its status before it reads the database, so its
 * own notFound() can only add `noindex`: a real 404 or a redirect has to be decided here, before.
 * If the database cannot be read, the page decides.
 */
async function locate(path: string) {
  try {
    const [, section, slug] = CONTENT_PAGE.exec(path) ?? [];
    if (section) return await currentPath(section as Section, slug);
    if (isListPath(path) && !(await HAS_CONTENT[path]())) return null;
  } catch {
    // No database.
  }
  return path;
}

const SAFE_METHODS = ["GET", "HEAD", "OPTIONS"];

/**
 * Cross-site request forgery. Browsers send `Origin` with every POST, PUT, PATCH and DELETE:
 * it must be the dashboard. The session cookie is not enough: the public site is on the same
 * "site" as the dashboard, so SameSite=Lax lets its pages send it.
 * Scripts (import/import.ts) send no Origin: they sign in, then use a Bearer header, which
 * no browser adds by itself.
 */
function isForgedChange(req: NextRequest, path: string) {
  if (SAFE_METHODS.includes(req.method)) return false;
  const origin = req.headers.get("origin");
  if (origin === null) return path !== "/api/auth/login" && !req.headers.get("authorization")?.startsWith("Bearer ");
  // Without ADMIN_URL (local use) the dashboard is on the host that was asked for.
  return ADMIN_ORIGIN ? origin !== ADMIN_ORIGIN : originOf(origin)?.split("//")[1] !== requestHost(req);
}

const isAdminHost = (req: NextRequest) => ADMIN_ORIGIN !== null && requestHost(req) === new URL(ADMIN_ORIGIN).host;

export async function proxy(req: NextRequest) {
  const isDashboard = ADMIN_ORIGIN ? isAdminHost(req) : isDashboardPage(req.nextUrl.pathname);
  return withSecurityHeaders(await route(req), { isDashboard, siteOrigin: SITE_ORIGIN });
}

async function route(req: NextRequest) {
  const path = req.nextUrl.pathname;

  if (isAdminApi(path) && isForgedChange(req, path)) return errorResponse(403, "FORBIDDEN", "Origine refusée");

  if (ADMIN_ORIGIN) {
    const onAdminHost = isAdminHost(req);

    if (onAdminHost) {
      if (path === "/") return redirectTo(ADMIN_ORIGIN, req, "/admin");
      // Public pages belong to the main domain.
      if (SITE_ORIGIN && !isDashboardPage(path) && !path.startsWith("/api/")) return redirectTo(SITE_ORIGIN, req);
    } else {
      if (isDashboardPage(path)) return redirectTo(ADMIN_ORIGIN, req);
      if (isAdminApi(path)) return errorResponse(404, "NOT_FOUND", "Ressource introuvable");
    }
  }

  if (isSitePage(path)) {
    const prefix = localePrefix(path);
    // English has a single URL: /en/treks -> /treks.
    if (prefix === DEFAULT_LOCALE) return redirectTo(SITE_ORIGIN ?? req.nextUrl.origin, req, path.slice(3) || "/");
    const locale = prefix ?? DEFAULT_LOCALE;
    const pagePath = (prefix ? path.slice(3) : path).replace(/(?<=.)\/$/, "") || "/";
    // One address per page: /Treks/Mount-Toubkal-Trek -> /treks/mount-toubkal-trek.
    const lowerPath = pagePath.toLowerCase();
    if (lowerPath !== pagePath && /^\/[a-z0-9/-]*$/.test(lowerPath)) {
      return redirectTo(SITE_ORIGIN ?? req.nextUrl.origin, req, localePath(locale, lowerPath));
    }
    const current = await locate(pagePath);
    // Without any published excursion visitors go to the treks: temporary, the page comes back with the first one.
    if (current === null && pagePath === "/excursions") {
      return redirectTo(SITE_ORIGIN ?? req.nextUrl.origin, req, localePath(locale, "/treks"), 307);
    }
    // /<locale>/404 matches no page: it renders app/global-not-found.tsx with a 404 status.
    if (current === null) return NextResponse.rewrite(new URL(`/${locale}/404`, req.url));
    if (current !== pagePath) return redirectTo(SITE_ORIGIN ?? req.nextUrl.origin, req, localePath(locale, current));
    if (prefix) return NextResponse.next();
    // Only en, fr and es reach app/(site)/[lang]: any other first segment is an English path (or a 404).
    return NextResponse.rewrite(new URL(`/${DEFAULT_LOCALE}${path === "/" ? "" : path}${req.nextUrl.search}`, req.url));
  }

  if (!path.startsWith("/api/admin/")) return NextResponse.next();

  // First filter only (signature and expiry). Every handler checks the account and its role in
  // the database (adminHandler, src/lib/auth/admin-handler.ts).
  const token = readToken(req);
  if (!token || !(await verifyToken(token))) return errorResponse(401, "UNAUTHORIZED", "Authentification requise");
  return NextResponse.next();
}

export const config = {
  // Everything except build assets and static files (photos, uploads, icons).
  matcher: ["/((?!_next/static|_next/image|images/|uploads/|icon\\.svg|apple-icon|favicon\\.ico|robots\\.txt|sitemap\\.xml).*)"],
};
