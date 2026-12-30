"use client";

import { useMemo } from "react";
import { useGetBlogsQuery } from "@/store/api/blogs-api";
import { useGetExperiencesQuery } from "@/store/api/experiences-api";
import type { EntityRef } from "@/types/entities";
import type { GuideRow } from "../site/guide";
import type { TripRow } from "../site/trip";

/** A destination of the dashboard. With its translations, the page names it in its own language. */
export type DestinationRef = EntityRef & { translations?: unknown };

type Ids = readonly { id: string }[] | undefined;

const pick = <T extends { id: string }>(all: readonly T[], ids: Ids) => all.filter(({ id }) => ids?.some((linked) => linked.id === id));

/** The published experiences among `ids`, as the page of a destination or of a guide shows them. */
export function useLinkedTrips(ids: Ids): TripRow[] {
  const { data } = useGetExperiencesQuery();
  // The cards have no map, and the list of the experiences does not bring it.
  return useMemo(() => pick(data ?? [], ids).flatMap((trip) => (trip.published ? [{ ...trip, map: null }] : [])), [data, ids]);
}

export function useLinkedGuides(ids: Ids): GuideRow[] {
  const { data } = useGetBlogsQuery();
  return useMemo(() => pick(data ?? [], ids).filter(({ status }) => status === "PUBLISHED"), [data, ids]);
}
