import { TripPage, tripPageMetadata } from "@/components/site/trip-detail";

// Every trip becomes a static page at its first visit: the build only needs one example, which does not exist.
export const instant = false;
export const generateStaticParams = () => [{ slug: "__placeholder__" }];

export function generateMetadata({ params }: PageProps<"/[lang]/treks/[slug]">) {
  return tripPageMetadata("trek", params);
}

export default function TrekPage({ params }: PageProps<"/[lang]/treks/[slug]">) {
  return <TripPage kind="trek" params={params} />;
}
