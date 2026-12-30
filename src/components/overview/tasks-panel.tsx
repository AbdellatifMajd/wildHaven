"use client";

import { useMemo } from "react";
import Link from "next/link";
import { BookOpen, Compass, Languages, Mail, MapPin, MessageSquareQuote, type LucideIcon } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Panel, PanelNote } from "@/components/shared/panel";
import { usePermissions } from "@/hooks/use-permissions";
import { useWritingLocale } from "@/hooks/use-writing-locale";
import { useGetBlogsQuery } from "@/store/api/blogs-api";
import { useGetWaitingQuery } from "@/store/api/bookings-api";
import { useGetDestinationsQuery } from "@/store/api/destinations-api";
import { useGetExperiencesQuery } from "@/store/api/experiences-api";
import { ROW, RowArrow, Rows } from "./rows";
import { contentTask, experienceTasks, toItem, waitingTask, type TaskId } from "./tasks";

const LOOK: Record<TaskId, { icon: LucideIcon; hint: "messages" | "reviews" | "drafts" | "translations" }> = {
  messages: { icon: Mail, hint: "messages" },
  reviews: { icon: MessageSquareQuote, hint: "reviews" },
  experiences: { icon: Compass, hint: "drafts" },
  destinations: { icon: MapPin, hint: "drafts" },
  guides: { icon: BookOpen, hint: "drafts" },
  translations: { icon: Languages, hint: "translations" },
};

/** What is left to do besides the requests: people who wait first, then the contents to finish. */
export function TasksPanel() {
  const { t } = useTranslation("overview");
  const { can } = usePermissions();
  const [writing] = useWritingLocale();
  const waiting = useGetWaitingQuery(undefined, { skip: !can("contactMessages.manage") });
  const experiences = useGetExperiencesQuery(undefined, { skip: !can("experiences.manage") });
  const destinations = useGetDestinationsQuery(undefined, { skip: !can("destinations.manage") });
  const guides = useGetBlogsQuery(undefined, { skip: !can("blogs.manage") });

  const tasks = useMemo(
    () => [
      ...waitingTask("messages", waiting.data?.messages ?? 0, "/admin/contact-messages?status=waiting"),
      ...waitingTask("reviews", waiting.data?.reviews ?? 0, "/admin/testimonials?status=PENDING"),
      ...experienceTasks(experiences.data ?? [], writing),
      ...contentTask(
        "destinations",
        (destinations.data ?? []).filter(({ published }) => !published).map(toItem(writing)),
        "/admin/destinations",
        "?status=draft",
      ),
      ...contentTask(
        "guides",
        (guides.data ?? []).filter(({ status }) => status === "DRAFT").map(toItem(writing)),
        "/admin/blogs",
        "?status=DRAFT",
      ),
    ],
    [waiting.data, experiences.data, destinations.data, guides.data, writing],
  );

  const queries = [waiting, experiences, destinations, guides];
  const all = {
    isLoading: queries.some(({ isLoading }) => isLoading),
    isError: queries.some(({ isError }) => isError),
    refetch: () => queries.filter(({ isError }) => isError).forEach(({ refetch }) => void refetch()),
  };

  return (
    <Panel title={t("tasks.title")}>
      <Rows query={all}>
        {tasks.length === 0 ? (
          <PanelNote>{t("tasks.empty")}</PanelNote>
        ) : (
          <ul className="divide-y">
            {tasks.map(({ id, count, name = "", href }) => {
              const { icon: Icon, hint } = LOOK[id];
              return (
                <li key={id}>
                  <Link href={href} className={ROW}>
                    <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium break-words">{t(`tasks.${id}`, { count, name })}</span>
                      <span className="block text-xs text-muted-foreground">{t(`taskHints.${hint}`)}</span>
                    </span>
                    <RowArrow />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Rows>
    </Panel>
  );
}
