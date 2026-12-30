"use client";

import type { TripNames } from "@/modules/bookings/trip-names";
import { useWritingLocale } from "./use-writing-locale";

/** The trip of a request or of a personal link, and its option, in the language of whoever reads the list. */
export function useTripName() {
  const [writing] = useWritingLocale();
  return ({ experience }: { experience: { names: TripNames } }) => experience.names[writing];
}
