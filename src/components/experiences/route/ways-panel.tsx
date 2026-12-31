"use client";

import { Check, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { useFormatters } from "@/hooks/use-formatters";
import { routeKind } from "@/modules/experiences/map.schema";
import { pathProblem } from "../map/ways";
import { NextButton } from "./place-panel";
import type { Itinerary } from "./use-itinerary";

/** Where a trail that is missing or wrong on the map is reported: the routing services follow it. */
const REPORT_URL = "https://www.openstreetmap.org/fixthemap";

/** One path, or several: is it the one that the guide follows? */
export function WaysPanel({ itinerary, ids }: { itinerary: Itinerary; ids: readonly string[] }) {
  const { t } = useTranslation("route");
  const format = useFormatters();
  const { stops, idOf, nameOf, hasNext } = itinerary;

  const ways = stops.flatMap((stop, index) => (ids.includes(stop.id) && stop.leg?.route ? [{ from: stops[index - 1], to: stop, leg: stop.leg }] : []));
  const asked = ways.filter(({ leg }) => !leg.verified);
  const problems = asked.map(({ from, to }) => ({ to, problem: pathProblem(from, to) }));
  const ready = problems.filter(({ problem }) => !problem).map(({ to }) => to.id);
  const [only] = ways.length === 1 ? ways : [];
  const kinds = [...new Set(ways.map(({ leg }) => routeKind(leg)))];

  return (
    <>
      <div className="grid gap-1 text-13">
        <p className="font-semibold break-words">
          {only ? t("way.label", { from: nameOf(only.from.id), to: nameOf(only.to.id) }) : t("pane.paths", { count: ways.length })}
        </p>
        {kinds.map((kind) => (
          <p key={kind} className="text-foreground-secondary">
            {t(`way.${kind}`)}
          </p>
        ))}
        {problems.map(
          ({ to, problem }) =>
            problem && (
              <p key={to.id} className="font-medium text-destructive">
                {problem === "straight" ? t("problems.routeStraight") : t("problems.stops", { name: nameOf(problem.stop.id), km: format.number(problem.km) })}
              </p>
            ),
        )}
        {ready.length > 0 && <p>{t("pane.pathQuestion")}</p>}
        {asked.length === 0 && !kinds.includes("computed") && <p>{t("way.confirmed")}</p>}
        {kinds.includes("computed") && (
          <p className="text-foreground-secondary">
            {t("way.wrong")}{" "}
            <a href={REPORT_URL} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
              {t("way.report")}
            </a>
          </p>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {ready.length > 0 && (
          <Button type="button" id={idOf("answer")} onClick={() => itinerary.confirmPaths(ready)}>
            <Check aria-hidden="true" />
            {t("pane.pathYes")}
          </Button>
        )}
        {asked.length > 0 && (
          <Button type="button" variant="outline" onClick={itinerary.cancel}>
            {t("pane.pathNo")}
          </Button>
        )}
        {only && (
          <Button type="button" variant="ghost" onClick={() => itinerary.removePath(only.to.id)}>
            <Trash2 aria-hidden="true" />
            {t("way.remove")}
          </Button>
        )}
        {hasNext && <NextButton itinerary={itinerary} />}
      </div>
    </>
  );
}
