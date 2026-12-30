"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { useTranslation } from "react-i18next";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/utils/cn";
import type { MapCanvasProps, MapProblem } from "./map-canvas";
import { useWasSeen } from "./use-was-seen";

const MapCanvas = dynamic(() => import("./map-canvas"), { ssr: false, loading: () => <Skeleton className="h-full rounded-none" /> });

/** The map of a form, downloaded when it comes on the screen. Without it, the form still works. */
export function MapFrame({ className, ...canvas }: Omit<MapCanvasProps, "onProblem"> & { className?: string }) {
  const { t } = useTranslation("route");
  const { ref, wasSeen } = useWasSeen<HTMLDivElement>();
  const [problem, setProblem] = useState<MapProblem | null>(null);
  return (
    <div className="grid grid-cols-1 gap-1.5">
      <div ref={ref} className={cn("relative overflow-hidden rounded-md border bg-muted has-[canvas:focus-visible]:ring-[3px] has-[canvas:focus-visible]:ring-ring/40", className)}>
        {wasSeen && problem !== "map" && <MapCanvas {...canvas} onProblem={setProblem} />}
        {problem === "map" && <p className="p-4 text-13 text-foreground-secondary">{t("map.missing")}</p>}
      </div>
      {problem === "basemap" && (
        <p role="status" className="text-xs text-foreground-secondary">
          {t("map.noBackground")}
        </p>
      )}
    </div>
  );
}
