import { BookingCall } from "@/components/site/chrome";
import { HOME_PHOTO } from "@/components/site/content";
import { getReviews, getSiteSettings, getTrips } from "@/components/site/data";
import { photoOf } from "@/components/site/i18n";
import { reviewWords } from "@/components/site/i18n/reviews";
import { getI18n } from "@/components/site/i18n/server";
import { Band, PageHead } from "@/components/site/parts";
import { officialPages, ProfileLinks } from "@/components/site/profile-links";
import { ReviewList } from "@/components/site/review-list";
import { pageMetadata } from "@/components/site/seo";
import { ownTitle } from "@/components/site/seo-text";

export const instant = false;

export async function generateMetadata() {
  const { locale, dict } = await getI18n();
  const words = reviewWords(locale);
  return pageMetadata({
    locale,
    title: ownTitle(words.searchTitle),
    description: words.searchDescription,
    path: "/reviews",
    image: photoOf(dict, HOME_PHOTO),
  });
}

/** Every published review. While there are none, src/proxy.ts answers that the page does not exist. */
export default async function ReviewsPage() {
  const { locale, dict } = await getI18n();
  const words = reviewWords(locale);
  const [reviews, trips, { profiles }] = await Promise.all([getReviews(), getTrips(locale), getSiteSettings()]);
  // The other sites are only named: their reviews, notes and logos are never copied here.
  const pages = officialPages(profiles, ["google", "tripadvisor"]);
  return (
    <main id="content">
      <PageHead crumbs={[{ name: dict.nav.reviews, path: "/reviews" }]} title={words.title} lead={words.lede} locale={locale} />
      <section className="band">
        <ReviewList reviews={reviews} trips={trips} locale={locale} />
      </section>
      {pages.length > 0 && (
        <Band title={words.elsewhere} intro={words.elsewhereText} tone="paper">
          <ProfileLinks pages={pages} />
        </Band>
      )}
      <BookingCall locale={locale} />
    </main>
  );
}
