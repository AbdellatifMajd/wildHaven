"use client";

import { useEffect, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { findByName, isLike, mergePlaces } from "@/modules/places/place.match";
import type { LngLat } from "@/utils/geo";
import { useGetKnownPlacesQuery, useLazyFindPlacesQuery } from "./places-api";

/** Letters from which a service is asked, and pause in the typing before it is. */
const MIN_LETTERS = 3;
const PAUSE_MS = 450;
const MAX_RESULTS = 10;

/** The answers do not change while the dashboard is open. */
const ONCE = { refetchOnFocus: false, refetchOnReconnect: false };

/**
 * Places called like `query`: the ones the site already knows, at once, then the suggestions of a
 * service when the typing pauses, then a wider search when it is asked for. `near`: the results
 * around this point come first.
 */
export function usePlaceSearch(query: string, near?: LngLat) {
  const { i18n } = useTranslation();
  const language = i18n.language.startsWith("en") ? "en" : "fr";
  const text = query.trim();
  const centre = near?.join();

  const { data: known, isLoading, isError } = useGetKnownPlacesQuery();
  const [suggest, suggested] = useLazyFindPlacesQuery(ONCE);
  const [search, found] = useLazyFindPlacesQuery(ONCE);

  const isLongEnough = text.length >= MIN_LETTERS;
  const canSuggest = isLongEnough && !!known?.canSuggest;

  useEffect(() => {
    if (!canSuggest) return;
    let request: ReturnType<typeof suggest> | undefined;
    const timer = setTimeout(() => {
      request = suggest({ mode: "suggest", q: text, near: centre, language }, true);
    }, PAUSE_MS);
    return () => {
      clearTimeout(timer);
      // Our server then leaves the service alone.
      request?.abort();
    };
  }, [canSuggest, suggest, text, centre, language]);

  const isSuggested = suggested.originalArgs?.q === text;
  const isFound = found.originalArgs?.q === text;

  const places = useMemo(() => {
    // The answer to the letters before these ones still helps: what no longer fits goes away.
    const suggestions = isLongEnough ? (suggested.data ?? []).filter((place) => isSuggested || isLike(place, text)) : [];
    return mergePlaces(findByName(known?.places ?? [], text, near), suggestions, isFound ? (found.data ?? []) : []).slice(0, MAX_RESULTS);
  }, [known, text, near, isLongEnough, suggested.data, isSuggested, isFound, found.data]);

  return {
    places,
    isSearching: (!!text && isLoading) || (canSuggest && (!isSuggested || suggested.isFetching)) || (isFound && found.isFetching),
    hasFailed: (!known && isError) || (canSuggest && isSuggested && suggested.isError) || (isFound && found.isError),
    /** Null: not available, or already done for this name. */
    searchWider:
      isLongEnough && known?.canSearch && !(isFound && !found.isError)
        ? () => void search({ mode: "search", q: text }, true)
        : null,
  };
}
