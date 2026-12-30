"use client";

import type { DestinationRef } from "@/components/preview/linked";
import { useGetDestinationsQuery } from "@/store/api/destinations-api";
import type { ExperienceDTO } from "@/types/entities";

const NONE: readonly DestinationRef[] = [];

/** The destinations that an experience can be linked to: its own ones until the whole list is known. */
export function useDestinations(saved: ExperienceDTO | undefined): readonly DestinationRef[] {
  const { data } = useGetDestinationsQuery();
  return data ?? saved?.destinations ?? NONE;
}
