/** A flag of src/components/site/journey/markers.ts, for the pin of a map. */
export function createFlag(path: string) {
  const flag = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  flag.setAttribute("viewBox", "0 0 24 24");
  flag.setAttribute("aria-hidden", "true");
  const shape = document.createElementNS(flag.namespaceURI, "path");
  shape.setAttribute("d", path);
  flag.append(shape);
  return flag;
}
