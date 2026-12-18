import { NextResponse, type NextRequest } from "next/server";
import { verifyToken } from "@/lib/auth/jwt";
import { AUTH_COOKIE } from "@/lib/auth/cookie";
import { experienceService } from "@/modules/experiences";

/**
 * One app, two hosts:
 * - the public site on NEXT_PUBLIC_SITE_URL (e.g. https://wildheaven.ma);
 * - the dashboard on ADMIN_URL (e.g. https://admin.wildheaven.ma): /admin/*, /login
 *   and the admin/auth APIs. Its `/` redirects to /admin.
 * Without ADMIN_URL (local development), every path is served on every host.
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
/** Roles that may use the admin API (the USER role has no dashboard). */
const TEAM_ROLES: readonly string[] = ["ADMIN", "EDITOR"];

const isAdminApi = (path: string) => path.startsWith("/api/admin/") || path.startsWith("/api/auth/");

function readToken(req: NextRequest) {
  const header = req.headers.get("authorization");
  if (header?.startsWith("Bearer ")) return header.slice(7);
  return req.cookies.get(AUTH_COOKIE)?.value;
}

const errorResponse = (status: number, code: string, message: string) =>
  NextResponse.json({ error: { code, message } }, { status });

/** Host the browser asked for (behind a reverse proxy, the forwarded one). */
const requestHost = (req: NextRequest) =>
  (req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? "").split(",")[0].trim().toLowerCase();

const redirectTo = (origin: string, req: NextRequest, pathname = req.nextUrl.pathname) =>
  NextResponse.redirect(new URL(`${pathname}${req.nextUrl.search}`, origin), 308);

/** Trip pages of the public site: /excursions/<slug> and /treks/<slug>. */
const TRIP_PAGE = /^\/(excursions|treks)\/([^/]+)\/?$/;

/**
 * With Cache Components a page sends its static shell (status 200) before it reads
 * the database, so its own notFound() can only add `noindex`. Unknown, unpublished
 * or wrong-kind trips get a real 404 here instead, before the page renders.
 * If the database cannot be read, the page decides.
 */
async function isMissingTrip(path: string) {
  const match = TRIP_PAGE.exec(path);
  if (!match) return false;
  try {
    return !(await experienceService.isPublished(
      decodeURIComponent(match[2]),
      match[1] === "excursions" ? "EXCURSION" : "TOUR",
    ));
  } catch {
    return false;
  }
}

export async function proxy(req: NextRequest) {
  const path = req.nextUrl.pathname;

  if (ADMIN_ORIGIN) {
    const onAdminHost = requestHost(req) === new URL(ADMIN_ORIGIN).host;

    if (onAdminHost) {
      if (path === "/") return redirectTo(ADMIN_ORIGIN, req, "/admin");
      // Public pages belong to the main domain.
      if (SITE_ORIGIN && !isDashboardPage(path) && !path.startsWith("/api/")) return redirectTo(SITE_ORIGIN, req);
    } else {
      if (isDashboardPage(path)) return redirectTo(ADMIN_ORIGIN, req);
      if (isAdminApi(path)) return errorResponse(404, "NOT_FOUND", "Ressource introuvable");
    }
  }

  // Any unmatched path renders app/global-not-found.tsx with a 404 status.
  if (await isMissingTrip(path)) return NextResponse.rewrite(new URL("/404", req.url));

  if (!path.startsWith("/api/admin/")) return NextResponse.next();

  const token = readToken(req);
  const user = token ? await verifyToken(token) : null;
  if (!user) return errorResponse(401, "UNAUTHORIZED", "Authentification requise");
  // /me stays open so the dashboard can tell a USER account it has no access.
  if (!TEAM_ROLES.includes(user.role) && path !== "/api/admin/me")
    return errorResponse(403, "FORBIDDEN", "Accès refusé");

  const headers = new Headers(req.headers);
  headers.set("x-user-id", user.sub);
  headers.set("x-user-role", user.role);
  return NextResponse.next({ request: { headers } });
}

export const config = {
  // Everything except build assets and static files (photos, uploads, icons).
  matcher: ["/((?!_next/static|_next/image|images/|uploads/|icon\\.svg|apple-icon|favicon\\.ico|robots\\.txt|sitemap\\.xml).*)"],
};
