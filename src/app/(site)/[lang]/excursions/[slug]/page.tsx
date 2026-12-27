import { TripPage, tripPageMetadata } from "@/components/site/trip-detail";

// No generateStaticParams for the slug: trips are read at request time (the Docker build has no database).
export function generateMetadata({ params }: PageProps<"/[lang]/excursions/[slug]">) {
  return tripPageMetadata("excursion", params);
}

export default function ExcursionPage({ params }: PageProps<"/[lang]/excursions/[slug]">) {
  return <TripPage kind="excursion" params={params} />;
}
