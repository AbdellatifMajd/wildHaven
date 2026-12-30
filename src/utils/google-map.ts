/** A map made with Google My Maps: the link of its viewer, of its editor or of its "embed" frame. */
export const GOOGLE_MAP_URL = /^https:\/\/(?:www\.)?google\.[a-z.]+\/maps\/d\/\S*[?&]mid=([\w-]{10,80})(?:[&#]\S*)?$/;

/** Null when the link is not one of a My Maps map. */
const addressOf = (link: string, view: "embed" | "viewer") => {
  const id = GOOGLE_MAP_URL.exec(link)?.[1];
  return id ? `https://www.google.com/maps/d/${view}?mid=${id}` : null;
};

/** Address of the frame that shows the map. */
export const googleMapFrame = (link: string) => addressOf(link, "embed");

/** The same map on Google's own site, for those who do not want the frame. */
export const googleMapPage = (link: string) => addressOf(link, "viewer");
