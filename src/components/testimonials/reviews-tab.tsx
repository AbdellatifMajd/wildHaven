"use client";

import { useMemo } from "react";
import { MessageSquareQuote } from "lucide-react";
import { useTranslation } from "react-i18next";
import { FilterSelect } from "@/components/shared/filter-select";
import { ListToolbar } from "@/components/shared/list-toolbar";
import { Pagination } from "@/components/shared/pagination";
import type { RowAction } from "@/components/shared/row-actions";
import { SearchInput } from "@/components/shared/search-input";
import { TableSkeleton } from "@/components/shared/skeletons";
import { CollectionState, EmptyState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { useFilterInAddress } from "@/hooks/use-address";
import { ALL, compareText, TABLE_PAGE_SIZES, useListControls } from "@/hooks/use-list-controls";
import { useMediaQuery } from "@/hooks/use-media-query";
import { useWritingLocale } from "@/hooks/use-writing-locale";
import { REVIEW_STATES } from "@/modules/testimonials/testimonial.rules";
import { useGetTestimonialsQuery } from "@/store/api/testimonials-api";
import type { TestimonialDTO } from "@/types/entities";
import { countStates, GENERAL, matchesFilters, reviewListConfig } from "./list-config";
import { ReviewCards } from "./review-cards";
import { ReviewTable } from "./review-table";

type ReviewsTabProps = {
  onOpen: (id: string) => void;
  actionsFor: (review: TestimonialDTO) => RowAction[];
  /** Asks a traveller for a review. */
  onAsk: () => void;
};

/** Every review received, with how many were published and how many were refused. */
export function ReviewsTab({ onOpen, actionsFor, onAsk }: ReviewsTabProps) {
  const { t } = useTranslation("testimonials");
  const isWide = useMediaQuery("(min-width: 768px)");
  const { data, isLoading, isError, refetch } = useGetTestimonialsQuery();
  const [statusInAddress, setStatus] = useFilterInAddress("status");
  const [tripInAddress, setTrip] = useFilterInAddress("trip");
  const [writing] = useWritingLocale();

  const trips = useMemo(() => {
    const titles = new Map(data?.map(({ experienceId, experience }) => [experienceId ?? GENERAL, experience?.names[writing] ?? t("general")]));
    return [...titles].map(([value, label]) => ({ value, label })).sort((a, b) => compareText(a.label, b.label));
  }, [data, t, writing]);
  const counts = useMemo(() => countStates(data ?? []), [data]);
  const status = REVIEW_STATES.find((item) => item === statusInAddress) ?? ALL;
  const trip = trips.find(({ value }) => value === tripInAddress)?.value ?? ALL;
  const matching = useMemo(() => data?.filter((review) => matchesFilters(review, { status, trip })), [data, status, trip]);
  const list = useListControls(matching, reviewListConfig);

  const filterBy = (set: (value: string | null) => void) => (value: string) => {
    set(value === ALL ? null : value);
    list.setPage(1);
  };
  const resetFilters = () => {
    setStatus(null);
    setTrip(null);
    list.resetFilters();
  };
  const listProps = { reviews: list.pageItems, onOpen, actionsFor };
  const total = data?.length ?? 0;

  return (
    <>
      {total > 0 && (
        <div className="text-13">
          <p className="font-medium tabular-nums">{REVIEW_STATES.map((state) => t(`counts.${state}`, { count: counts[state] })).join(" · ")}</p>
          <p className="text-muted-foreground">{t("fairness")}</p>
        </div>
      )}

      <ListToolbar
        isFiltered={list.isFiltered || status !== ALL || trip !== ALL}
        onReset={resetFilters}
        search={<SearchInput value={list.query} onChange={list.setQuery} placeholder={t("filters.searchPlaceholder")} />}
        filters={
          <>
            <FilterSelect
              label={t("filters.status")}
              value={status}
              onValueChange={filterBy(setStatus)}
              options={[
                { value: ALL, label: t("filters.allStatuses") },
                ...REVIEW_STATES.map((value) => ({ value, label: t(`status.${value}`) })),
              ]}
            />
            <FilterSelect
              className="max-sm:basis-full"
              label={t("filters.experience")}
              value={trip}
              onValueChange={filterBy(setTrip)}
              options={[{ value: ALL, label: t("filters.allExperiences") }, ...trips]}
            />
          </>
        }
      />

      <CollectionState
        isLoading={isLoading}
        isError={isError}
        onRetry={() => void refetch()}
        totalCount={total}
        filteredCount={list.filteredCount}
        onResetFilters={resetFilters}
        skeleton={<TableSkeleton columns={isWide ? 5 : 2} />}
        empty={
          <EmptyState
            icon={MessageSquareQuote}
            title={t("empty.title")}
            description={t("empty.description")}
            action={
              <Button variant="outline" onClick={onAsk}>
                {t("ask.title")}
              </Button>
            }
          />
        }
      >
        {isWide ? <ReviewTable {...listProps} sort={list.sort} onSort={list.toggleSort} /> : <ReviewCards {...listProps} />}
        <Pagination
          page={list.page}
          pageCount={list.pageCount}
          pageSize={list.pageSize}
          pageSizeOptions={TABLE_PAGE_SIZES}
          itemCount={list.filteredCount}
          totalCount={total}
          onPageChange={list.setPage}
          onPageSizeChange={list.setPageSize}
        />
      </CollectionState>
    </>
  );
}
