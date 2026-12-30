"use client";

import { useCallback, useLayoutEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Copy, ExternalLink, Eye, EyeOff, Pencil, Star, StarOff, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import type { RowAction } from "@/components/shared/row-actions";
import { useErrorMessage } from "@/hooks/use-error-message";
import { useWritingLocale } from "@/hooks/use-writing-locale";
import { useCopyExperienceMutation, useDeleteExperienceMutation, useUpdateExperienceMutation } from "@/store/api/experiences-api";
import { siteHref } from "@/utils/site-url";
import { savedPath } from "./form/address";
import { needsOf, type ExperienceRow } from "./list-config";

const DONE = { publish: "published", unpublish: "unpublished", delete: "deleted" } as const;

/** `notReady`: asked to publish a page that lacks something. Its words stay while the window closes. */
export type ListQuestion = { kind: keyof typeof DONE | "notReady"; row: ExperienceRow; isOpen: boolean };

/** What can be done to an experience from the list, with the question asked before. */
export function useExperienceActions(canManage: boolean) {
  const { t } = useTranslation("experiences");
  const router = useRouter();
  const errorMessage = useErrorMessage();
  const [writing] = useWritingLocale();
  const [question, setQuestion] = useState<ListQuestion | null>(null);
  const [update, updating] = useUpdateExperienceMutation();
  const [remove, removing] = useDeleteExperienceMutation();
  const [copy, copying] = useCopyExperienceMutation();

  const open = (id: string, step = "") => router.push(`/admin/experiences/${id}/edit${step}`);
  const ask = (kind: keyof typeof DONE, row: ExperienceRow) =>
    setQuestion({ row, isOpen: true, kind: kind === "publish" && needsOf(row).length > 0 ? "notReady" : kind });
  const close = useCallback(() => setQuestion((current) => current && { ...current, isOpen: false }), []);
  // Pages stay mounted: a question left open would still cover the screen when the page comes back.
  useLayoutEffect(() => close, [close]);

  const confirm = async () => {
    if (!question) return;
    const { kind, row } = question;
    const { id } = row.experience;
    if (kind === "notReady") return open(id, "?step=review");
    try {
      if (kind === "delete") await remove(id).unwrap();
      else await update({ id, changes: { published: kind === "publish" } }).unwrap();
      toast.success(t(`toasts.${DONE[kind]}`));
    } catch (error) {
      toast.error(errorMessage(error, { IN_USE: t("list.inUse") }));
    }
    close();
  };

  const feature = async ({ experience: { id, featured } }: ExperienceRow) => {
    try {
      await update({ id, changes: { featured: !featured } }).unwrap();
      toast.success(t(featured ? "toasts.unfeatured" : "toasts.featured"));
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  /** The form of the copy opens: its name is the first thing to change. */
  const duplicate = async ({ experience }: ExperienceRow) => {
    const told = { id: "copy" };
    toast.loading(t("list.copying"), told);
    try {
      const { id } = await copy(experience.id).unwrap();
      toast.success(t("toasts.copied"), told);
      open(id);
    } catch (error) {
      toast.error(errorMessage(error), told);
    }
  };

  const actionsOf = (row: ExperienceRow): RowAction[] => {
    const { id, published, featured } = row.experience;
    const page = () => window.open(siteHref(savedPath(row.experience, writing)), "_blank", "noopener");
    const view: RowAction[] = published ? [{ key: "view", label: t("form.viewPage"), icon: ExternalLink, onSelect: page }] : [];
    if (!canManage) return view;
    return [
      { key: "edit", label: t("list.actions.edit"), icon: Pencil, onSelect: () => open(id) },
      ...view,
      published
        ? { key: "unpublish", label: t("form.actions.unpublish"), icon: EyeOff, onSelect: () => ask("unpublish", row) }
        : { key: "publish", label: t("form.actions.publish"), icon: Eye, onSelect: () => ask("publish", row) },
      // The home page only shows what is online.
      ...(published || featured
        ? [
            {
              key: "feature",
              label: t(featured ? "list.actions.unfeature" : "list.actions.feature"),
              icon: featured ? StarOff : Star,
              onSelect: () => void feature(row),
            },
          ]
        : []),
      { key: "copy", label: t("list.actions.copy"), icon: Copy, onSelect: () => void duplicate(row), disabled: copying.isLoading },
      { key: "delete", label: t("list.actions.delete"), icon: Trash2, onSelect: () => ask("delete", row), destructive: true, separated: true },
    ];
  };

  return { question, ask, close, confirm, actionsOf, isBusy: updating.isLoading || removing.isLoading };
}
