/**
 * Drawings of the two markers that are not a stop like the others, in a square of 24: a flag where
 * the trip starts, a chequered one where it ends. The map, the sketch and the legend share them.
 */
export const START_FLAG = "M5 2h2v1.5h12l-3 4.5 3 4.5H7V22H5Z";
/** Its white squares are holes (`fill-rule`, in map.css). */
export const END_FLAG =
  "M5 2h2v1.5h12v9H7V22H5ZM7 3.5h3v3H7ZM13 3.5h3v3h-3ZM10 6.5h3v3h-3ZM16 6.5h3v3h-3ZM7 9.5h3v3H7ZM13 9.5h3v3h-3Z";
