"use client";

import { useLayoutEffect } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowUpDown, Info, Users } from "lucide-react";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { RoleGuard } from "@/components/auth/role-guard";
import { listInWords } from "@/components/experiences/form/list-in-words";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { ContentRow } from "@/components/shared/content-row";
import { CreateButton } from "@/components/shared/create-button";
import { PageHeader } from "@/components/shared/page-header";
import { RowActions } from "@/components/shared/row-actions";
import { TableSkeleton } from "@/components/shared/skeletons";
import { EmptyState, ErrorState } from "@/components/shared/states";
import { publicationTone, StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { useOpenedInAddress } from "@/hooks/use-address";
import { useErrorMessage } from "@/hooks/use-error-message";
import { useOrder } from "@/hooks/use-order";
import { useWritingLocale } from "@/hooks/use-writing-locale";
import { useGetSettingsQuery } from "@/store/api/settings-api";
import { useGetTeamQuery, useOrderTeamMutation } from "@/store/api/team-api";
import type { TeamMemberDTO } from "@/types/entities";
import { MemberQuestion } from "./member-question";
import { needsOf, roleIn, toForm, untranslatedLocales } from "./member-model";
import { useTeamActions } from "./use-team-actions";

const OrderEditor = dynamic(() => import("@/components/shared/order-editor").then((module) => module.OrderEditor), {
  ssr: false,
  loading: () => <TableSkeleton columns={1} rows={4} />,
});

/** The people shown on the page "Qui sommes-nous ?", in the order of the site. */
export function TeamView() {
  return (
    <RoleGuard permission="team.manage">
      <Team />
    </RoleGuard>
  );
}

function Team() {
  const { t } = useTranslation("team");
  const { t: tc } = useTranslation();
  const { t: tContent } = useTranslation("content");
  const { data = [], isLoading, isError, refetch } = useGetTeamQuery();
  const ordering = useOpenedInAddress("order");
  const { ordered, move } = useTeamOrder(data);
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
              <CreateButton label={t("add")} href="/admin/team/new" />
            </>
          )
        }
      />
      {isLoading ? (
        <TableSkeleton columns={2} rows={4} />
      ) : isError && data.length === 0 ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : ordered.length === 0 ? (
        <EmptyState icon={Users} title={t("empty.title")} description={t("empty.description")} />
      ) : isOrdering ? (
        <OrderEditor
          groups={[
            {
              key: "team",
              rows: ordered.map(({ id, name, photo, published }) => ({
                id,
                name,
                photo,
                note: published ? undefined : tContent("publishing.draft"),
              })),
            },
          ]}
          onMove={move}
          onDone={ordering.close}
        />
      ) : (
        <Members members={ordered} />
      )}
      {!isOrdering && <HiddenPageNotice members={ordered} />}
    </>
  );
}

/** The members in the order being made, saved at each move. */
function useTeamOrder(members: readonly TeamMemberDTO[]) {
  const { t } = useTranslation();
  const errorMessage = useErrorMessage();
  const [saveOrder] = useOrderTeamMutation();

  return useOrder(members, async (ids) => {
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

function Members({ members }: { members: readonly TeamMemberDTO[] }) {
  const { t } = useTranslation("team");
  const { t: tContent } = useTranslation("content");
  const { asked, ask, close, confirm, open, actionsOf, isLoading } = useTeamActions();
  const notesOf = useNotes();
  const [writing] = useWritingLocale();

  // Pages stay mounted: a question left open would still cover the screen when the page comes back.
  useLayoutEffect(() => close, [close]);

  return (
    <>
      <ul className="divide-y rounded-md border">
        {members.map((member) => (
          <ContentRow
            key={member.id}
            photo={member.photo}
            position="50% 25%"
            name={member.name}
            href={`/admin/team/${member.id}/edit`}
            badge={
              <StatusBadge tone={publicationTone(member.published)}>
                {tContent(member.published ? "publishing.online" : "publishing.draft")}
              </StatusBadge>
            }
            details={roleIn(member, writing)}
            notes={notesOf(member)}
            shortcuts={
              !member.published && (
                <Button variant="outline" size="sm" onClick={() => ask("publish", member)}>
                  {t("actions.publish")}
                </Button>
              )
            }
            menu={<RowActions label={t("actions.label", { name: member.name })} actions={actionsOf(member)} />}
          />
        ))}
      </ul>
      <MemberQuestion
        kind={asked && asked.kind !== "notReady" ? asked.kind : null}
        name={asked?.member.name ?? ""}
        member={asked?.member}
        isLoading={isLoading}
        onClose={close}
        onConfirm={(kind) => void confirm(kind)}
      />
      <ConfirmDialog
        open={asked?.kind === "notReady"}
        onOpenChange={(isOpen) => !isOpen && close()}
        title={t("questions.notReady.title", { name: asked?.member.name ?? "" })}
        description={asked && notesOf(asked.member)[0]}
        confirmLabel={t("questions.notReady.open")}
        onConfirm={() => asked && open(asked.member)}
      />
    </>
  );
}

/** What is left to do for a member: what is missing, then the languages to translate. */
function useNotes() {
  const { t, i18n } = useTranslation("team");
  return (member: TeamMemberDTO) => {
    const form = toForm(member);
    const needs = needsOf(form).map((need) => t(`notes.needs.${need}`));
    const languages = untranslatedLocales(form.texts).map((locale) => t(`notes.languages.${locale}`));
    return [
      needs.length > 0 && t(member.published ? "notes.toAdd" : "notes.missing", { list: listInWords(needs, i18n.language) }),
      languages.length > 0 && t("notes.untranslated", { list: listInWords(languages, i18n.language) }),
    ].filter((note) => note !== false);
  };
}

/** Why the page of the team is not on the site yet. */
function HiddenPageNotice({ members }: { members: readonly TeamMemberDTO[] }) {
  const { t } = useTranslation("team");
  const { data: settings } = useGetSettingsQuery();
  const isShown = !settings || Object.values(settings.about).some(Boolean) || members.some(({ published }) => published);
  if (isShown) return null;
  return (
    <div className="flex items-start gap-2.5 rounded-md border bg-muted p-3 text-13 text-foreground-secondary">
      <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <p>
        {t("hidden.text")}{" "}
        <Link href="/admin/settings#about" className="font-medium text-foreground underline underline-offset-2">
          {t("hidden.link")}
        </Link>
      </p>
    </div>
  );
}
