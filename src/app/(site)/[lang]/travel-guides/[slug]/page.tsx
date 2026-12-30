import { notFound } from "next/navigation";
import { BookingCall } from "@/components/site/chrome";
import { getGuides, getPlaces, getTeam, getTrips } from "@/components/site/data";
import { GuideView } from "@/components/site/guide-view";
import { getLocale } from "@/components/site/i18n/server";
import { JsonLd } from "@/components/site/json-ld";
import { tripsOf } from "@/components/site/related";
import { guideMetadata, guideSchema } from "@/components/site/seo";

// Every guide becomes a static page at its first visit: the build only needs one example, which does not exist.
export const instant = false;
export const generateStaticParams = () => [{ slug: "__placeholder__" }];

type Props = PageProps<"/[lang]/travel-guides/[slug]">;

/** The guide, or the not-found page when it is unknown or not published. */
async function findGuide({ params }: Props) {
  const [{ slug }, locale] = await Promise.all([params, getLocale()]);
  const guide = (await getGuides(locale)).find((item) => item.slug === slug);
  if (!guide) notFound();
  return { guide, locale };
}

export async function generateMetadata(props: Props) {
  const { guide, locale } = await findGuide(props);
  return guideMetadata(guide, locale);
}

export default async function TravelGuidePage(props: Props) {
  const { guide, locale } = await findGuide(props);
  const [places, trips, team] = await Promise.all([getPlaces(locale), getTrips(locale), getTeam(locale)]);
  // Somebody who has not agreed to appear on the site is not in the team: the guide is then not signed.
  const people = {
    writer: team.find(({ id }) => id === guide.writerId),
    reviewer: team.find(({ id }) => id === guide.reviewerId),
  };
  const around = { place: places.find(({ id }) => id === guide.destinationId), trips: tripsOf(guide, trips), places, ...people };
  return (
    <>
      <JsonLd data={guideSchema(guide, locale, people)} />
      <GuideView guide={guide} locale={locale} around={around}>
        <BookingCall locale={locale} />
      </GuideView>
    </>
  );
}
