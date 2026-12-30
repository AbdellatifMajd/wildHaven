"use client";

import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { CreateButton } from "@/components/shared/create-button";
import { PageHeader } from "@/components/shared/page-header";
import { usePermissions } from "@/hooks/use-permissions";
import { AudiencePanel } from "./audience-panel";
import { RequestsPanel, UpcomingPanel } from "./booking-panels";
import { TasksPanel } from "./tasks-panel";

/**
 * First page of the dashboard: who is waiting for an answer, what is left to do, who leaves soon and
 * how the site does. Every line opens the place where it is handled.
 */
export function OverviewView() {
  const { t } = useTranslation("overview");
  const { user, can } = usePermissions();
  // Fixed for the life of the page: nothing changes place between two renders.
  const [now] = useState(() => Date.now());
  const today = useMemo(() => {
    const date = new Date(now);
    return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  }, [now]);

  return (
    <>
      <PageHeader
        title={t("title")}
        description={user && t("greeting", { name: user.name })}
        actions={can("experiences.manage") && <CreateButton label={t("newExperience")} href="/admin/experiences/new" />}
      />
      <div className="grid items-start gap-3 lg:grid-cols-2">
        {can("bookings.manage") && <RequestsPanel now={now} />}
        <TasksPanel />
        {can("bookings.manage") && <UpcomingPanel today={today} />}
        {can("analytics.view") && <AudiencePanel />}
      </div>
    </>
  );
}
