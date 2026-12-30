import { MAP_STYLE_URL } from "./map-style";

/**
 * Security headers that depend on the host (public site or dashboard). They are set by
 * src/proxy.ts because ADMIN_URL is only known at run time. The headers that are the same
 * everywhere are in next.config.ts; HSTS is in deploy/Caddyfile.
 *
 * No nonce: pages are partially prerendered, and a prerendered shell cannot carry one
 * (node_modules/next/dist/docs/01-app/02-guides/content-security-policy.md).
 */
/** Background maps (src/components/map/base-map.ts). */
const TILES = `${new URL(MAP_STYLE_URL).origin} https://tiles.maps.eox.at`;
/** Google My Maps frames of the trip pages (src/utils/google-map.ts). */
const GOOGLE = "https://www.google.com";

const COMMON = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  `connect-src 'self' ${TILES}`,
  "worker-src 'self' blob:",
  "form-action 'self'",
  "base-uri 'self'",
  "object-src 'none'",
];

const policy = (...own: string[]) => [...COMMON, ...own].join("; ");

/** `next dev` needs eval and a WebSocket: the policies are for production builds. */
const isProduction = process.env.NODE_ENV === "production";

export function withSecurityHeaders<T extends Response>(res: T, { isDashboard, siteOrigin }: { isDashboard: boolean; siteOrigin: string | null }): T {
  if (!isProduction) return res;
  if (isDashboard) {
    // 'self': the live preview is a frame of the dashboard itself. The site may be framed by it too.
    res.headers.set("Content-Security-Policy", policy(`frame-src 'self' ${GOOGLE}${siteOrigin ? ` ${siteOrigin}` : ""}`, "frame-ancestors 'self'"));
    res.headers.set("X-Frame-Options", "SAMEORIGIN");
  } else {
    res.headers.set("Content-Security-Policy", policy(`frame-src ${GOOGLE}`, `frame-ancestors 'self'${ADMIN ? ` ${ADMIN}` : ""}`));
  }
  return res;
}

const ADMIN = (() => {
  try {
    return process.env.ADMIN_URL ? new URL(process.env.ADMIN_URL).origin : null;
  } catch {
    return null;
  }
})();
