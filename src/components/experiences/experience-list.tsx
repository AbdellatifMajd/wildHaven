"use client";

import { useDeferredValue, useId, useMemo, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { ContentRow } from "@/components/shared/content-row";
import { FilterSelect } from "@/components/shared/filter-select";
import { ListToolbar } from "@/components/shared/list-toolbar";
import { RowActions } from "@/components/shared/row-actions";
import { SearchInput } from "@/components/shared/search-input";
import { NoResultsState } from "@/components/shared/states";
import { publicationTone, StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { useFilterInAddress } from "@/hooks/use-address";
import { ALL } from "@/hooks/use-list-controls";
import { ExperienceQuestion } from "./experience-question";
import { listInWords } from "./form/list-in-words";
import { coverOf, GROUPS, incompleteLocales, listed, needsOf, SORTS, STATES, type ExperienceRow, type SortId } from "./list-config";
import { useExperienceActions } from "./use-experience-actions";

const SORT_IDS = Object.keys(SORTS) as SortId[];

/** The experiences in the two lists of the site: their state, what is left to write, and what can be done with each. */
export function ExperienceList({ rows, canManage }: { rows: readonly ExperienceRow[]; canManage: boolean }) {
  const { t } = useTranslation("experiences");
  const { t: tc } = useTranslation();
  const [typeInAddress, setType] = useFilterInAddress("type");
  const [stateInAddress, setState] = useFilterInAddress("status");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortId>("website");
  const { question, ask, close, confirm, actionsOf, isBusy } = useExperienceActions(canManage);
  const { missing, notesOf } = useNotes();

  const type = GROUPS.find((item) => item === typeInAddress) ?? ALL;
  const state = STATES.find((item) => item === stateInAddress) ?? ALL;
  const searched = useDeferredValue(query);
  const shown = useMemo(() => listed(rows, { type, state, query: searched }, sort), [rows, type, state, searched, sort]);
  const filterBy = (set: (value: string | null) => void) => (value: string) => set(value === ALL ? null : value);
  const reset = () => {
    setQuery("");
    setType(null);
    setState(null);
  };

  return (
    <>
      <ListToolbar
        isFiltered={query.trim() !== "" || type !== ALL || state !== ALL}
        onReset={reset}
        search={<SearchInput value={query} onChange={setQuery} placeholder={t("list.search")} />}
        filters={
          <>
            <FilterSelect
              label={t("list.type")}
              value={type}
              onValueChange={filterBy(setType)}
              options={[{ value: ALL, label: t("list.allTypes") }, ...GROUPS.map((value) => ({ value, label: t(`list.groups.${value}`) }))]}
            />
            <FilterSelect
              label={t("list.state")}
              value={state}
              onValueChange={filterBy(setState)}
              options={[{ value: ALL, label: t("list.allStates") }, ...STATES.map((value) => ({ value, label: t(`list.${value}`) }))]}
            />
            <FilterSelect
              label={tc("list.sortBy")}
              value={sort}
              onValueChange={setSort}
              options={SORT_IDS.map((value) => ({ value, label: t(`list.sort.${value}`) }))}
            />
          </>
        }
      />
      {shown.length === 0 && <NoResultsState onReset={reset} />}
      {GROUPS.map((group) => {
        const items = shown.filter(({ experience }) => experience.type === group);
        return (
          items.length > 0 && (
            <Group key={group} title={t(`list.groups.${group}`)}>
              {items.map((row) => (
                <ExperienceItem
                  key={row.experience.id}
                  row={row}
                  href={canManage ? `/admin/experiences/${row.experience.id}/edit` : undefined}
                  notes={notesOf(row)}
                  onPublish={canManage && !row.experience.published ? () => ask("publish", row) : undefined}
                  menu={<RowActions label={t("list.actions.label", { name: row.name })} actions={actionsOf(row)} />}
                />
              ))}
            </Group>
          )
        );
      })}
      {question && (
        <ExperienceQuestion
          question={question}
          missing={missing(question.row)}
          isLoading={isBusy}
          onClose={close}
          onConfirm={() => void confirm()}
        />
      )}
    </>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="grid grid-cols-1 gap-2">
      <h2 id={id} className="text-15 font-semibold">
        {title}
      </h2>
      <ul className="divide-y rounded-md border">{children}</ul>
    </section>
  );
}

type ExperienceItemProps = {
  row: ExperienceRow;
  /** Absent for a role that only reads the list. */
  href?: string;
  notes: readonly string[];
  /** Absent when it is online. */
  onPublish?: () => void;
  menu: ReactNode;
};

function ExperienceItem({ row: { experience, name }, href, notes, onPublish, menu }: ExperienceItemProps) {
  const { t } = useTranslation("experiences");
  const { t: tContent } = useTranslation("content");
  const { published, days, featured } = experience;
  const details = [days > 1 && t("list.days", { count: days }), featured && t("list.featured")].filter(Boolean).join(" · ");

  return (
    <ContentRow
      heading="h3"
      photo={coverOf(experience)}
      position={experience.imagePosition}
      name={name}
      href={href}
      badge={<StatusBadge tone={publicationTone(published)}>{tContent(published ? "publishing.online" : "publishing.draft")}</StatusBadge>}
      details={details || undefined}
      notes={notes}
      shortcuts={
        onPublish && (
          <Button variant="outline" size="sm" onClick={onPublish}>
            {t("form.actions.publish")}
          </Button>
        )
      }
      menu={menu}
    />
  );
}

/** What is left to write: what a draft lacks to be published, then the languages that are not complete. */
function useNotes() {
  const { t, i18n } = useTranslation("experiences");
  const missing = (row: ExperienceRow) => t("list.missing", { list: listInWords(needsOf(row).map((need) => t(`list.needs.${need}`)), i18n.language) });
  const notesOf = (row: ExperienceRow) => {
    const languages = incompleteLocales(row).map((locale) => t(`languages.in.${locale}`));
    return [
      ...(!row.experience.published && needsOf(row).length > 0 ? [missing(row)] : []),
      ...(languages.length > 0 ? [t("list.incomplete", { list: listInWords(languages, i18n.language) })] : []),
    ];
  };
  return { missing, notesOf };
}
