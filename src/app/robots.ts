import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/components/site/seo";

/** robots.txt of the public site. The admin host answers its own (deploy/Caddyfile). */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/admin", "/login"] },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
