"use client";

import { useEffect, useState, type MouseEvent } from "react";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { z } from "zod";
import { imageAltsSchema, readJson, type ImageAlts } from "@/modules/shared/content.schema";
import { localizeGuide, toGuideSource, type GuideRow } from "../site/guide";
import { GuideView } from "../site/guide-view";
import type { Locale } from "../site/i18n";
import { localizeName, localizePlace, toPlaceSource, type PlaceRow } from "../site/place";
import { PlaceView } from "../site/place-view";
import { localizeMember, toMemberSource, type MemberRow } from "../site/team";
import { localizeTrip, toTripSource, type TripRow } from "../site/trip";
import { TripView } from "../site/trip-view";
import { pageMessage, readMessage, sendMessage, type PageMessage } from "./message";

/** As `imageAltsSchema`, also for the photos that are not on the server yet (`blob:` addresses). */
const altsSchema = z.record(z.string(), imageAltsSchema.valueType);
const withAlts = <S extends { alts: ImageAlts }>(source: S, stored: unknown): S => ({ ...source, alts: readJson(altsSchema, stored, {}) });

const toTrip = (row: TripRow, locale: Locale) => localizeTrip(withAlts(toTripSource(row), row.imageAlts), locale);
const toPlace = (row: PlaceRow, locale: Locale) => localizePlace(withAlts(toPlaceSource(row), row.imageAlts), locale);
const toGuide = (row: GuideRow, locale: Locale) => localizeGuide(toGuideSource(row), locale);
const toMember = (row: MemberRow | null, locale: Locale) => row && localizeMember(toMemberSource(row), locale);

/** The same views as on the site, with the same data. */
function Page({ page, locale, whatsapp }: PageMessage) {
  switch (page.kind) {
    case "experience": {
      const places = page.places.map((place) => localizeName(place, locale));
      return <TripView trip={toTrip(page.row, locale)} locale={locale} around={{ places, whatsapp }} />;
    }
    case "destination": {
      const trips = page.trips.map((row) => toTrip(row, locale));
      const guides = page.guides.map((row) => toGuide(row, locale));
      return <PlaceView place={toPlace(page.row, locale)} locale={locale} around={{ trips, guides, whatsapp }} />;
    }
    case "guide": {
      const trips = page.trips.map((row) => toTrip(row, locale));
      const place = page.place && localizeName(page.place, locale);
      const people = { writer: toMember(page.writer, locale), reviewer: toMember(page.reviewer, locale) };
      return <GuideView guide={toGuide(page.row, locale)} locale={locale} around={{ place, trips, ...people }} />;
    }
  }
}

/** A link would leave the preview. The ones to a part of the page work, and so do the buttons (photos, map). */
function stopLink(event: MouseEvent) {
  const link = event.target instanceof Element && event.target.closest("a");
  if (link && !link.getAttribute("href")?.startsWith("#")) event.preventDefault();
}

/** Content of the frame of the live preview (./preview-frame.tsx): the page that the form around it sends. */
export function PreviewScreen() {
  const [message, setMessage] = useState<PageMessage | null>(null);

  useEffect(() => {
    if (window.parent === window) return;
    const receive = (event: MessageEvent) => {
      const received = readMessage(event, window.parent, pageMessage);
      if (received) setMessage(received);
    };
    window.addEventListener("message", receive);
    sendMessage(window.parent, { type: "preview-ready" });
    return () => window.removeEventListener("message", receive);
  }, []);

  if (!message) return null;
  return (
    // Without a router, the links do not load the pages that they lead to.
    <AppRouterContext value={null}>
      <div lang={message.locale} onClickCapture={stopLink} onAuxClickCapture={stopLink}>
        <Page {...message} />
      </div>
    </AppRouterContext>
  );
}
