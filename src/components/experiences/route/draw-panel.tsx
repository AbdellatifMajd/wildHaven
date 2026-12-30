"use client";

import { Check, Minus, Plus, Undo2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { useFormatters } from "@/hooks/use-formatters";
import type { LngLat } from "@/utils/geo";
import { pathProblem } from "../map/trip-file";
import type { Drawing } from "./shown";
import type { Itinerary } from "./use-itinerary";

/** A path drawn by hand, with the mouse, a finger, or the buttons and the arrows of the keyboard. */
export function DrawPanel({ itinerary, drawing, centre }: { itinerary: Itinerary; drawing: Drawing; centre: LngLat | null }) {
  const { t } = useTranslation("route");
  const format = useFormatters();
  const { stops, idOf, nameOf } = itinerary;
  const index = stops.findIndex(({ id }) => id === drawing.id);
  const [from, to] = [stops[index - 1], stops[index]];
  if (!from || !to) return null;
  const problem = pathProblem(from, { ...to, leg: { mode: "walk", verified: false, route: drawing.route } });

  return (
    <>
      <div className="grid gap-1 text-13">
        <p className="font-semibold break-words">{t("way.label", { from: nameOf(from.id), to: nameOf(to.id) })}</p>
        <p>{t("draw.hint")}</p>
        {problem && (
          <p id={idOf("problem")} className="text-foreground-secondary">
            {problem === "straight" ? t("draw.straight") : t("problems.stops", { name: nameOf(problem.stop.id), km: format.number(problem.km) })}
          </p>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" id={idOf("answer")} disabled={!centre} onClick={() => centre && itinerary.addPoint(centre)}>
          <Plus aria-hidden="true" />
          {t("draw.addPoint")}
        </Button>
        <Button type="button" variant="outline" disabled={!centre || drawing.route.length < 3} onClick={() => centre && itinerary.removePoint(centre)}>
          <Minus aria-hidden="true" />
          {t("draw.removePoint")}
        </Button>
        <Button type="button" variant="outline" disabled={!drawing.before} onClick={itinerary.undoDrawing}>
          <Undo2 aria-hidden="true" />
          {t("draw.undo")}
        </Button>
        <Button type="button" disabled={!!problem} aria-describedby={problem ? idOf("problem") : undefined} onClick={() => itinerary.keepDrawing(true)}>
          <Check aria-hidden="true" />
          {t("draw.yes")}
        </Button>
        <Button type="button" variant="outline" disabled={!drawing.before} onClick={() => itinerary.keepDrawing(false)}>
          {t("draw.later")}
        </Button>
        <Button type="button" variant="ghost" onClick={itinerary.cancel}>
          {t("search.cancel")}
        </Button>
      </div>
    </>
  );
}
