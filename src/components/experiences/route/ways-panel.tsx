"use client";

import { Check, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { useFormatters } from "@/hooks/use-formatters";
import { routeKind, type MapLeg } from "@/modules/experiences/map.schema";
import { pathProblem, type MissingWay } from "../map/trip-file";
import { NextButton } from "./place-panel";
import type { ProposedFigures } from "./shown";
import type { Itinerary } from "./use-itinerary";

type WaysPanelProps = {
  itinerary: Itinerary;
  ids: readonly string[];
  missing?: readonly MissingWay[];
  proposed?: ProposedFigures;
};

/** One path, or all those of a file: is it the one that the guide follows? */
export function WaysPanel({ itinerary, ids, missing = [], proposed }: WaysPanelProps) {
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
        {missing.length > 0 && (
          <>
            <p>{t("pane.found", { count: ways.length, total: ways.length + missing.length })}</p>
            <ul className="list-disc pl-5">
              {missing.map(({ from, to, stop, km }) => (
                <li key={to.id}>
                  {t("pane.missing", { from: nameOf(from.id), to: nameOf(to.id) })}
                  {stop && ` ${t(km ? "pane.missingFar" : "pane.missingUnplaced", { name: nameOf(stop.id), km: km && format.number(km) })}`}
                </li>
              ))}
            </ul>
          </>
        )}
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
        {only && proposed && <Proposed figures={proposed} leg={only.leg} onUse={() => itinerary.changeWay(only.to.id, proposed)} />}
        {ready.length > 0 && <p>{t("pane.pathQuestion")}</p>}
        {asked.length === 0 && <p>{t("way.confirmed")}</p>}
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

/** What a service says of the path that it computed. It becomes a figure of the trip when somebody takes it. */
function Proposed({ figures: { distanceKm, ascentM }, leg, onUse }: { figures: ProposedFigures; leg: MapLeg; onUse: () => void }) {
  const { t } = useTranslation("route");
  const format = useFormatters();
  if (!distanceKm) return null;
  const isUsed = leg.distanceKm === distanceKm && leg.ascentM === ascentM;
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <p>
        {t("pane.proposed", {
          figures: t(ascentM ? "file.distanceAndClimb" : "file.distance", { km: format.number(distanceKm), m: format.number(ascentM ?? 0) }),
        })}
      </p>
      {!isUsed && (
        <Button type="button" variant="outline" size="sm" onClick={onUse}>
          {t("pane.takeFigures")}
        </Button>
      )}
    </div>
  );
}
