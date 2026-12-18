import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Page not found", robots: { index: false } };

/**
 * notFound() called by a page of the public site, e.g. a trip unpublished while the
 * page was loading (src/proxy.ts answers unknown trips with a 404 before rendering).
 * Unmatched URLs render app/global-not-found.tsx.
 */
export default function SiteNotFound() {
  return (
    <main className="section notfound">
      <p className="eyebrow">Error 404</p>
      <h1 className="title-center">
        Page <em>not found</em>
      </h1>
      <p className="lede-center">This page does not exist or has moved.</p>
      <Link className="pill pill-dark" href="/">
        Back to the home page
      </Link>
    </main>
  );
}
