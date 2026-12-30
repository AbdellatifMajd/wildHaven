import { TripPage, tripPageMetadata } from "@/components/site/trip-detail";

// Every trip becomes a static page at its first visit: the build only needs one example, which does not exist.
export const instant = false;
export const generateStaticParams = () => [{ slug: "__placeholder__" }];

export function generateMetadata({ params }: PageProps<"/[lang]/excursions/[slug]">) {
  return tripPageMetadata("excursion", params);
}

export default function ExcursionPage({ params }: PageProps<"/[lang]/excursions/[slug]">) {
  return <TripPage kind="excursion" params={params} />;
}
