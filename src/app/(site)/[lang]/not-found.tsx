import type { Metadata } from "next";
import Link from "next/link";
import { localePath } from "@/components/site/i18n";
import { getI18n } from "@/components/site/i18n/server";
import { Rich } from "@/components/site/parts";

export async function generateMetadata(): Promise<Metadata> {
  const { dict } = await getI18n();
  return { title: dict.meta.notFound, robots: { index: false } };
}

/**
 * notFound() called by a page of the public site, e.g. a trip unpublished while the
 * page was loading (src/proxy.ts answers unknown trips with a 404 before rendering).
 * Unmatched URLs render app/global-not-found.tsx.
 */
export default async function SiteNotFound() {
  const { locale, dict } = await getI18n();
  return (
    <main id="content" className="notfound">
      <h1 className="display">
        <Rich text={dict.notFound.title} />
      </h1>
      <p className="lead">{dict.notFound.text}</p>
      <div className="actions">
        <Link className="pill pill-dark" href={localePath(locale, "/treks")}>
          {dict.home.seeTreks}
        </Link>
        <Link className="pill pill-outline" href={localePath(locale, "/")}>
          {dict.notFound.back}
        </Link>
      </div>
    </main>
  );
}
