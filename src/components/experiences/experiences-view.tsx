"use client";

import { useMemo } from "react";
import dynamic from "next/dynamic";
import { ArrowUpDown, Compass, Info } from "lucide-react";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { CreateButton } from "@/components/shared/create-button";
import { PageHeader } from "@/components/shared/page-header";
import { TableSkeleton } from "@/components/shared/skeletons";
import { EmptyState, ErrorState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { useOpenedInAddress } from "@/hooks/use-address";
import { useErrorMessage } from "@/hooks/use-error-message";
import { useOrder } from "@/hooks/use-order";
import { usePermissions } from "@/hooks/use-permissions";
import { useWritingLocale } from "@/hooks/use-writing-locale";
import { useGetExperiencesQuery, useOrderExperiencesMutation } from "@/store/api/experiences-api";
import type { ExperienceDTO } from "@/types/entities";
import { ExperienceList } from "./experience-list";
import { coverOf, GROUPS, toRow } from "./list-config";

const OrderEditor = dynamic(() => import("@/components/shared/order-editor").then((module) => module.OrderEditor), {
  ssr: false,
  loading: () => <TableSkeleton columns={1} rows={8} />,
});

/** The treks and the excursions, in the order of the site. The editors only read them. */
export function ExperiencesView() {
  const { t } = useTranslation("experiences");
  const { t: tc } = useTranslation();
  const { t: tContent } = useTranslation("content");
  const { can } = usePermissions();
  const canManage = can("experiences.manage");
  const { data = [], isLoading, isError, refetch } = useGetExperiencesQuery();
  const [writing] = useWritingLocale();
  const ordering = useOpenedInAddress("order");
  const { ordered, move } = useExperienceOrder(data);
  const rows = useMemo(() => ordered.map((experience) => toRow(experience, writing)), [ordered, writing]);
  const isOrdering = canManage && ordering.id !== null && rows.length > 1;
  const createButton = canManage && <CreateButton label={t("list.add")} href="/admin/experiences/new" />;

  return (
    <>
      <PageHeader
        title={t("title")}
        description={t("description")}
        actions={
          canManage &&
          !isOrdering && (
            <>
              {rows.length > 1 && (
                <Button variant="outline" className="touch:min-w-11" onClick={() => ordering.open("1")}>
                  <ArrowUpDown aria-hidden="true" />
                  <span className="max-sm:sr-only">{tc("order.change")}</span>
                </Button>
              )}
              {createButton}
            </>
          )
        }
      />
      {!canManage && (
        <p className="flex items-center gap-2 rounded-md border px-3 py-2 text-13 text-foreground-secondary">
          <Info className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          {t("list.readOnly")}
        </p>
      )}
      {isLoading ? (
        <TableSkeleton columns={2} />
      ) : isError && data.length === 0 ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={Compass}
          title={t("list.empty.title")}
          description={t(canManage ? "list.empty.description" : "list.empty.readOnly")}
          action={createButton}
        />
      ) : isOrdering ? (
        <OrderEditor
          groups={GROUPS.map((type) => ({
            key: type,
            title: t(`list.groups.${type}`),
            rows: rows
              .filter(({ experience }) => experience.type === type)
              .map(({ experience, name }) => ({
                id: experience.id,
                name,
                photo: coverOf(experience),
                note: experience.published ? undefined : tContent("publishing.draft"),
              })),
          }))}
          onMove={move}
          onDone={ordering.close}
        />
      ) : (
        <ExperienceList rows={rows} canManage={canManage} />
      )}
    </>
  );
}

/** The experiences in the order being made, saved at each move. */
function useExperienceOrder(experiences: readonly ExperienceDTO[]) {
  const { t } = useTranslation();
  const errorMessage = useErrorMessage();
  const [saveOrder] = useOrderExperiencesMutation();

  return useOrder(experiences, async (ids) => {
    try {
      await saveOrder(ids).unwrap();
      toast.success(t("order.saved"), { id: "order" });
      return true;
    } catch (error) {
      toast.error(errorMessage(error, { CONFLICT: t("order.changed") }), { id: "order" });
      return false;
    }
  });
}
