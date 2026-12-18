import { TripPage, tripPageMetadata } from "@/components/site/trip-detail";

// No generateStaticParams: trips are read at request time (the Docker build has no database).
export function generateMetadata({ params }: PageProps<"/excursions/[slug]">) {
  return tripPageMetadata("excursion", params);
}

export default function ExcursionPage({ params }: PageProps<"/excursions/[slug]">) {
  return <TripPage kind="excursion" params={params} />;
}
