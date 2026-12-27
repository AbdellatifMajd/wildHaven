/** A map made with Google My Maps: the link of its viewer, of its editor or of its "embed" frame. */
export const GOOGLE_MAP_URL = /^https:\/\/(?:www\.)?google\.[a-z.]+\/maps\/d\/\S*[?&]mid=([\w-]{10,80})(?:[&#]\S*)?$/;

/** Address of the frame that shows the map, or null when the link is not one of a My Maps map. */
export function googleMapFrame(link: string) {
  const id = GOOGLE_MAP_URL.exec(link)?.[1];
  return id ? `https://www.google.com/maps/d/embed?mid=${id}` : null;
}
