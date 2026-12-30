"use client";

import dynamic from "next/dynamic";
import { ArrowUpDown, MapPin } from "lucide-react";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { RoleGuard } from "@/components/auth/role-guard";
import { CreateButton } from "@/components/shared/create-button";
import { PageHeader } from "@/components/shared/page-header";
import { TableSkeleton } from "@/components/shared/skeletons";
import { EmptyState, ErrorState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { useOpenedInAddress } from "@/hooks/use-address";
import { useErrorMessage } from "@/hooks/use-error-message";
import { useOrder } from "@/hooks/use-order";
import { useWritingLocale } from "@/hooks/use-writing-locale";
import { namesOf } from "@/modules/shared/names";
import {
  useDeleteDestinationMutation,
  useGetDestinationsQuery,
  useOrderDestinationsMutation,
  useUpdateDestinationMutation,
} from "@/store/api/destinations-api";
import type { DestinationDTO } from "@/types/entities";
import { toImageList } from "@/utils/images";
import { DESTINATION } from "./destination-model";
import { PageList } from "./page-form/page-list";

const OrderEditor = dynamic(() => import("@/components/shared/order-editor").then((module) => module.OrderEditor), {
  ssr: false,
  loading: () => <TableSkeleton columns={1} rows={4} />,
});

const photoOf = ({ images }: DestinationDTO) => toImageList(images)[0];

/** The destinations, in the order of the site. */
export function DestinationsView() {
  return (
    <RoleGuard permission="destinations.manage">
      <Destinations />
    </RoleGuard>
  );
}

function Destinations() {
  const { t } = useTranslation("destinations");
  const { t: tc } = useTranslation();
  const { t: tContent } = useTranslation("content");
  const [writing] = useWritingLocale();
  const { data = [], isLoading, isError, refetch } = useGetDestinationsQuery();
  const ordering = useOpenedInAddress("order");
  const { ordered, move } = useDestinationOrder(data);
  const isOrdering = ordering.id !== null && ordered.length > 1;

  return (
    <>
      <PageHeader
        title={t("title")}
        description={t("description")}
        actions={
          !isOrdering && (
            <>
              {ordered.length > 1 && (
                <Button variant="outline" className="touch:min-w-11" onClick={() => ordering.open("1")}>
                  <ArrowUpDown aria-hidden="true" />
                  <span className="max-sm:sr-only">{tc("order.change")}</span>
                </Button>
              )}
              <CreateButton label={t("add")} href="/admin/destinations/new" />
            </>
          )
        }
      />
      {isLoading ? (
        <TableSkeleton columns={2} rows={4} />
      ) : isError && data.length === 0 ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : ordered.length === 0 ? (
        <EmptyState icon={MapPin} title={t("empty.title")} description={t("empty.description")} />
      ) : isOrdering ? (
        <OrderEditor
          groups={[
            {
              key: "destinations",
              rows: ordered.map((destination) => ({
                id: destination.id,
                name: namesOf(destination)[writing],
                photo: photoOf(destination),
                note: destination.published ? undefined : tContent("publishing.draft"),
              })),
            },
          ]}
          onMove={move}
          onDone={ordering.close}
        />
      ) : (
        <DestinationList destinations={ordered} />
      )}
    </>
  );
}

function DestinationList({ destinations }: { destinations: readonly DestinationDTO[] }) {
  const { t } = useTranslation("destinations");
  const [update, updating] = useUpdateDestinationMutation();
  const [remove, removing] = useDeleteDestinationMutation();

  const detailsOf = ({ experiences, guides }: DestinationDTO) =>
    [
      experiences.length > 0 && t("counts.experiences", { count: experiences.length }),
      guides.length > 0 && t("counts.guides", { count: guides.length }),
    ]
      .filter(Boolean)
      .join(" · ") || undefined;

  return (
    <PageList
      model={DESTINATION}
      pages={destinations}
      list="/admin/destinations"
      photoOf={photoOf}
      detailsOf={detailsOf}
      deleteNote={t("deleteDescription")}
      store={{
        update: (id, changes) => update({ id, changes }).unwrap(),
        remove: (id) => remove(id).unwrap(),
        isBusy: updating.isLoading || removing.isLoading,
      }}
    />
  );
}

/** The destinations in the order being made, saved at each move. */
function useDestinationOrder(destinations: readonly DestinationDTO[]) {
  const { t } = useTranslation();
  const errorMessage = useErrorMessage();
  const [saveOrder] = useOrderDestinationsMutation();

  return useOrder(destinations, async (ids) => {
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
