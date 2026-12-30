import { BookingCall } from "@/components/site/chrome";
import { HOME_PHOTO } from "@/components/site/content";
import { getGuides, getPlaces } from "@/components/site/data";
import { photoOf } from "@/components/site/i18n";
import { guideWords } from "@/components/site/i18n/guides";
import { getI18n } from "@/components/site/i18n/server";
import { GuideCards } from "@/components/site/page-card";
import { PageHead } from "@/components/site/parts";
import { pageMetadata } from "@/components/site/seo";
import { ownTitle } from "@/components/site/seo-text";

export const instant = false;

export async function generateMetadata() {
  const { locale, dict } = await getI18n();
  const words = guideWords(locale);
  const guides = await getGuides(locale);
  return pageMetadata({
    locale,
    title: ownTitle(words.searchTitle),
    description: words.lede,
    path: "/travel-guides",
    image: guides.find(({ photo }) => photo)?.photo ?? photoOf(dict, HOME_PHOTO),
  });
}

/** Published travel guides. While there are none, src/proxy.ts answers that the page does not exist. */
export default async function TravelGuidesPage() {
  const { locale, dict } = await getI18n();
  const words = guideWords(locale);
  const [guides, places] = await Promise.all([getGuides(locale), getPlaces(locale)]);
  return (
    <main id="content">
      <PageHead crumbs={[{ name: dict.nav.guides, path: "/travel-guides" }]} title={words.title} lead={words.lede} locale={locale} />
      <section className="band">
        <h2 className="sr-only">{dict.nav.guides}</h2>
        <GuideCards guides={guides} places={places} locale={locale} isFirst />
      </section>
      <BookingCall locale={locale} />
    </main>
  );
}
