"use client";

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useFormatters } from "@/hooks/use-formatters";
import type { AnalyticsReport } from "@/modules/analytics/analytics.schema";

export function CountryFigures({ countries }: { countries: AnalyticsReport["countries"] }) {
  const { t } = useTranslation("analytics");
  const { locale, number } = useFormatters();
  const names = useMemo(() => new Intl.DisplayNames([locale], { type: "region" }), [locale]);
  const most = Math.max(...countries.map(({ visitors }) => visitors));

  return (
    <ul className="space-y-3 p-4 text-13">
      {countries.map(({ code, visitors }) => (
        <li key={code}>
          <span className="flex justify-between gap-3">
            <span>{code ? names.of(code) : t("countries.others")}</span>
            <span className="tabular-nums">{number(visitors)}</span>
          </span>
          <span className="mt-1 block h-1.5 min-w-0.5 rounded-r-sm bg-chart" style={{ width: `${(visitors / most) * 100}%` }} aria-hidden="true" />
        </li>
      ))}
    </ul>
  );
}
