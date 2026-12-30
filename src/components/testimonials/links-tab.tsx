"use client";

import { Link2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { ConfirmDeleteDialog, ConfirmDialog } from "@/components/shared/confirm-dialog";
import { FilterSelect } from "@/components/shared/filter-select";
import { ListToolbar } from "@/components/shared/list-toolbar";
import { Pagination } from "@/components/shared/pagination";
import { SearchInput } from "@/components/shared/search-input";
import { TableSkeleton } from "@/components/shared/skeletons";
import { CollectionState, EmptyState } from "@/components/shared/states";
import { ALL, TABLE_PAGE_SIZES, useListControls } from "@/hooks/use-list-controls";
import { useMediaQuery } from "@/hooks/use-media-query";
import { LINK_DAYS } from "@/modules/reviews/invite.schema";
import { useGetReviewInvitesQuery } from "@/store/api/review-invites-api";
import type { ReviewInviteDTO } from "@/types/entities";
import { LinkCards, LinkTable } from "./link-list";
import { linkListConfig, LINK_STATES, personOf } from "./list-config";
import { useLinkActions } from "./use-link-actions";

type LinksTabProps = {
  onSend: (link: ReviewInviteDTO) => void;
  onSeeReview: (id: string) => void;
};

/** The personal links made by the team: sent, used, expired or cancelled. */
export function LinksTab(props: LinksTabProps) {
  const { t } = useTranslation("testimonials");
  const isWide = useMediaQuery("(min-width: 768px)");
  const { data, isLoading, isError, refetch } = useGetReviewInvitesQuery();
  const list = useListControls(data, linkListConfig);
  const { mainActionFor, actionsFor, cancellation, deletion } = useLinkActions(props);
  const listProps = { links: list.pageItems, mainActionFor, actionsFor };
  const nameOf = (link: ReviewInviteDTO | null) => ({ name: link ? personOf(link) : "" });

  return (
    <>
      <p className="text-13 text-muted-foreground">{t("links.intro", { days: LINK_DAYS })}</p>

      <ListToolbar
        isFiltered={list.isFiltered}
        onReset={list.resetFilters}
        search={<SearchInput value={list.query} onChange={list.setQuery} placeholder={t("links.searchPlaceholder")} />}
        filters={
          <FilterSelect
            label={t("links.columns.state")}
            value={list.filters.state}
            onValueChange={(value) => list.setFilter("state", value)}
            options={[
              { value: ALL, label: t("links.allStates") },
              ...LINK_STATES.map((value) => ({ value, label: t(`links.state.${value}`) })),
            ]}
          />
        }
      />

      <CollectionState
        isLoading={isLoading}
        isError={isError}
        onRetry={() => void refetch()}
        totalCount={list.totalCount}
        filteredCount={list.filteredCount}
        onResetFilters={list.resetFilters}
        skeleton={<TableSkeleton columns={isWide ? 5 : 2} />}
        empty={<EmptyState icon={Link2} title={t("links.empty.title")} description={t("links.empty.description")} />}
      >
        {isWide ? <LinkTable {...listProps} sort={list.sort} onSort={list.toggleSort} /> : <LinkCards {...listProps} />}
        <Pagination
          page={list.page}
          pageCount={list.pageCount}
          pageSize={list.pageSize}
          pageSizeOptions={TABLE_PAGE_SIZES}
          itemCount={list.filteredCount}
          totalCount={list.totalCount}
          onPageChange={list.setPage}
          onPageSizeChange={list.setPageSize}
        />
      </CollectionState>

      <ConfirmDialog
        open={cancellation.open}
        onOpenChange={cancellation.onOpenChange}
        title={t("links.cancel.title", nameOf(cancellation.target))}
        description={t("links.cancel.description", nameOf(cancellation.target))}
        cancelLabel={t("links.cancel.back")}
        confirmLabel={t("links.actions.cancel")}
        onConfirm={cancellation.confirm}
        isLoading={cancellation.isLoading}
      />
      <ConfirmDeleteDialog
        open={deletion.open}
        onOpenChange={deletion.onOpenChange}
        title={t("links.delete.title", nameOf(deletion.target))}
        description={t("links.delete.description")}
        onConfirm={deletion.confirm}
        isLoading={deletion.isLoading}
      />
    </>
  );
}
