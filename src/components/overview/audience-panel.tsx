"use client";

import { useTranslation } from "react-i18next";
import { METRICS } from "@/components/analytics/figures";
import { Panel, PanelNote } from "@/components/shared/panel";
import { useFormatters } from "@/hooks/use-formatters";
import { useWritingLocale } from "@/hooks/use-writing-locale";
import { useGetAnalyticsQuery } from "@/store/api/analytics-api";
import { Rows } from "./rows";

/** The site over the last 30 days, in three figures. */
export function AudiencePanel() {
  const { t } = useTranslation(["overview", "analytics"]);
  const format = useFormatters();
  const query = useGetAnalyticsQuery(30);
  const [writing] = useWritingLocale();
  const report = query.data;
  const [favourite] = report?.experiences.filter(({ views }) => views > 0) ?? [];

  return (
    <Panel title={t("audience.title")} link={{ href: "/admin/analytics", label: t("audience.link") }}>
      <Rows query={query}>
        {report?.since ? (
          <>
            <dl className="grid grid-cols-3 gap-3 p-4">
              {METRICS.map((metric) => (
                <div key={metric} className="flex min-w-0 flex-col-reverse justify-end">
                  <dt className="text-xs text-muted-foreground">{t(`analytics:metrics.${metric}`)}</dt>
                  <dd className="text-2xl font-semibold tabular-nums">{format.number(report.totals[metric])}</dd>
                </div>
              ))}
            </dl>
            {favourite && (
              <p className="border-t px-4 py-2.5 text-13">
                <span className="text-muted-foreground">{t("audience.mostViewed")}</span>{" "}
                <span className="font-medium">{favourite.names[writing]}</span>{" "}
                <span className="text-muted-foreground">· {t("audience.views", { count: favourite.views, number: format.number(favourite.views) })}</span>
              </p>
            )}
          </>
        ) : (
          <PanelNote>{t("analytics:chart.beforeStart")}</PanelNote>
        )}
      </Rows>
    </Panel>
  );
}
