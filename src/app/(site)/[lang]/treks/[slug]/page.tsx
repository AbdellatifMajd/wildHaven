import { TripPage, tripPageMetadata } from "@/components/site/trip-detail";

// No generateStaticParams for the slug: trips are read at request time (the Docker build has no database).
export function generateMetadata({ params }: PageProps<"/[lang]/treks/[slug]">) {
  return tripPageMetadata("trek", params);
}

export default function TrekPage({ params }: PageProps<"/[lang]/treks/[slug]">) {
  return <TripPage kind="trek" params={params} />;
}
