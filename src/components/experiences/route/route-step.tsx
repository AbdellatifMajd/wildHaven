"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { CircleAlert, List, Map as MapIcon } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { cn } from "@/utils/cn";
import { googleMapFrame } from "@/utils/google-map";
import { ExperienceText } from "../form/experience-text";
import type { ExperienceFormApi } from "../form/use-experience-form";
import { mapProblems } from "../map/map-model";
import { Days } from "./days";
import { GoogleMapCard } from "./google-map-card";
import { MapPane } from "./map-pane";
import { RouteOptions } from "./route-options";
import { TripFile } from "./trip-file";
import { UndoBar } from "./undo-bar";
import { useItinerary, type Itinerary } from "./use-itinerary";
import { Visitors } from "./visitors";

/** What the keyboard reaches stops before the bars that would hide it: "Liste / Carte", then "Annuler". */
const UNDER_SWITCH = "@max-4xl:[&_:is(button,input,textarea,summary)]:scroll-mt-14";
const ABOVE_UNDO_BAR = "[&_:is(button,input,textarea,summary)]:scroll-mb-16";

/**
 * Second step of the form: what is done day by day, and the places in order, found by their names.
 * The map is beside them, or takes their place on a phone.
 */
export function RouteStep({ api }: { api: ExperienceFormApi }) {
  const { t } = useTranslation("route");
  const itinerary = useItinerary(api);
  const { form, fieldId, goTo } = api;
  const { map, googleMap, days } = form;
  const { stops, view, setView, idOf, nameOf } = itinerary;
  const [detailsId, setDetailsId] = useState<string | null>(null);
  /** The map of the site is being prepared, while the visitors still see the one of Google. */
  const [isPreparing, setIsPreparing] = useState(false);
  const hasGoogleMap = !!googleMapFrame(googleMap.trim());
  const hasMap = !hasGoogleMap || stops.length > 0 || isPreparing;

  // The step stays mounted: when it comes back, it is to show a field of the list.
  useLayoutEffect(() => () => setView("list"), [setView]);

  const problems = mapProblems(map, days).map(({ index, reason }) => {
    const { id, day } = stops[index];
    return { id, reason, name: `${index + 1}. ${nameOf(id)}`, text: t(`problems.${reason}`, { day }) };
  });

  const openDetails = (id: string) => {
    flushSync(() => setDetailsId(id));
    goTo("map.place");
  };
  const openProblem = ({ id, reason }: (typeof problems)[number]) => (reason === "invalid" ? openDetails(id) : itinerary.select(id));

  const prepare = () => {
    flushSync(() => setIsPreparing(true));
    document.getElementById(idOf("search"))?.focus();
  };

  return (
    <div className={cn("@container flex flex-col gap-4", itinerary.canUndo && ABOVE_UNDO_BAR)}>
      <GoogleMapCard api={api} onPrepare={hasMap ? null : prepare} />
      {hasMap && <ViewSwitch itinerary={itinerary} />}
      <div
        className={cn(
          "grid scroll-mt-14 grid-cols-1 items-start gap-4",
          hasMap && cn("@4xl:grid-cols-[minmax(0,1fr)_minmax(22rem,26rem)] @4xl:gap-6", UNDER_SWITCH),
        )}
      >
        <div className={cn("grid grid-cols-1 gap-4", hasMap ? view === "map" && "@max-4xl:hidden" : "max-w-3xl")}>
          {/* The checks of the last step lead here: first what there is to correct or to confirm. */}
          <div id={fieldId("map")} role="group" tabIndex={-1} aria-label={t("title")} className="grid grid-cols-1 gap-4 outline-none">
            {problems.length > 0 && (
              <ul className="grid gap-1 rounded-md border border-destructive p-3 text-13">
                {problems.map((problem) => (
                  <li key={`${problem.id}-${problem.reason}`} className="flex gap-2">
                    <CircleAlert className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden="true" />
                    <span className="min-w-0">
                      <button type="button" onClick={() => openProblem(problem)} className="block text-left font-medium underline underline-offset-2 touch:min-h-11">
                        {problem.name}
                      </button>
                      {problem.text}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            {hasMap && <Visitors api={api} itinerary={itinerary} className="@4xl:hidden" />}
            <ExperienceText api={api} field="startPoint" hint={t("ends.start")} />
          </div>
          <Days
            api={api}
            itinerary={itinerary}
            hasPlaces={hasMap}
            problemOf={(id) => problems.find((problem) => problem.id === id)?.text}
            onDetails={openDetails}
          />
          <ExperienceText api={api} field="endPoint" hint={t("ends.end")} />
          {hasMap && <TripFile api={api} itinerary={itinerary} />}
          <RouteOptions api={api} itinerary={itinerary} placeId={detailsId} onPlaceChange={setDetailsId} />
        </div>
        {hasMap && (
          <MapPane
            itinerary={itinerary}
            className={cn("@4xl:sticky @4xl:top-[calc(var(--sticky-top,0px)+1rem)]", view === "list" && "@max-4xl:hidden")}
          >
            <Visitors api={api} itinerary={itinerary} />
          </MapPane>
        )}
      </div>
      <UndoBar itinerary={itinerary} />
    </div>
  );
}

const VIEWS = [
  { id: "list", Icon: List },
  { id: "map", Icon: MapIcon },
] as const;

/** On a narrow screen, the list or the map. The list is found again where it was left. */
function ViewSwitch({ itinerary: { view, setView } }: { itinerary: Itinerary }) {
  const { t } = useTranslation("route");
  const bar = useRef<HTMLDivElement>(null);
  const listTop = useRef(0);

  useEffect(() => {
    const page = document.getElementById("main-content");
    if (!page || view !== "list") return;
    const keep = () => {
      listTop.current = page.scrollTop;
    };
    keep();
    page.addEventListener("scroll", keep, { passive: true });
    return () => page.removeEventListener("scroll", keep);
  }, [view]);

  useLayoutEffect(() => {
    const isUsed = !!bar.current?.offsetParent;
    if (!isUsed) return;
    // Not the bar: it is already at the top of the screen, wherever the list was.
    if (view === "map") bar.current?.nextElementSibling?.scrollIntoView({ block: "start" });
    else document.getElementById("main-content")?.scrollTo({ top: listTop.current });
  }, [view]);

  return (
    <div
      ref={bar}
      role="group"
      aria-label={t("view.label")}
      className="sticky top-[var(--sticky-top,0px)] z-10 grid grid-cols-2 gap-1 rounded-md border bg-background p-1 @4xl:hidden"
    >
      {VIEWS.map(({ id, Icon }) => (
        <Button key={id} type="button" variant={view === id ? "default" : "ghost"} aria-pressed={view === id} onClick={() => setView(id)}>
          <Icon aria-hidden="true" />
          {t(`view.${id}`)}
        </Button>
      ))}
    </div>
  );
}
