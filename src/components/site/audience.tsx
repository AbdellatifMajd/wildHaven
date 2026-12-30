"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import type { VisitInput } from "@/modules/analytics/analytics.schema";
import { hasRefusalSignal, isRefused } from "./audience-choice";

/** What this tab already said. The server counts a visitor once a day anyway. */
const sent = new Set<string>();

function send(type: VisitInput["type"]) {
  const path = location.pathname;
  // The address of a traveller's own page is its key: it goes nowhere.
  if (path.includes("/review/")) return;
  const trip = new URLSearchParams(location.search).get("trip") ?? undefined;
  const key = `${type} ${path} ${trip}`;
  if (sent.has(key) || hasRefusalSignal() || isRefused()) return;
  sent.add(key);

  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const visit: VisitInput = { type, path, trip, zone };
  // A visit that is not counted is nobody's problem.
  fetch("/api/visits", { method: "POST", body: JSON.stringify(visit), keepalive: true, priority: "low" }).catch(() => {});
}

/**
 * Tells the server which pages are seen, the clicks to WhatsApp and the booking forms that are
 * begun. No cookie, no outside service (see modules/analytics and /privacy).
 */
export function Audience() {
  const pathname = usePathname();

  useEffect(() => {
    // A page prepared in advance or opened in another tab counts when it is seen.
    const onVisible = () => {
      if (document.visibilityState === "visible") send("view");
    };
    onVisible();
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [pathname]);

  useEffect(() => {
    const onClick = ({ target }: MouseEvent) => {
      if (target instanceof Element && target.closest('a[href^="https://wa.me/"]')) send("whatsapp");
    };
    const onInput = () => {
      if (location.pathname.endsWith("/book")) send("booking");
    };
    document.addEventListener("click", onClick);
    document.addEventListener("input", onInput);
    return () => {
      document.removeEventListener("click", onClick);
      document.removeEventListener("input", onInput);
    };
  }, []);

  return null;
}
