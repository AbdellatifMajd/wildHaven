import type { MetadataRoute } from "next";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");

/** robots.txt of the public site. The admin host answers its own (deploy/Caddyfile). */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/admin", "/login"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
