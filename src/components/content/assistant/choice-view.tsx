"use client";

import { useTranslation } from "react-i18next";
import { AppImage } from "@/components/shared/app-image";
import { MAX_PHOTOS, type AssistantTask } from "@/modules/assistant/assistant.schema";
import type { ContentLocale } from "@/modules/shared/content.schema";
import { isWritten } from "@/modules/shared/text-fields";
import { OptionList } from "./option-list";
import { choicesOf, isFull, targetsOf, tasksOf, usualOf, type Order } from "./orders";
import type { Page } from "./page";

type ChoiceViewProps = {
  page: Page;
  /** Name of a field, or of a photo. */
  nameOf: (field: string) => string;
  /** What the button that opened the panel has already decided. */
  decided: { task?: AssistantTask; target?: ContentLocale };
  order: Order;
  onChange: (order: Order) => void;
};

/** What to write: the task, the language of a translation, then the texts or the photos. */
export function ChoiceView({ page, nameOf, decided, order, onChange }: ChoiceViewProps) {
  const { t } = useTranslation("assistant");
  const { t: content } = useTranslation("content");
  const { task, target, fields } = order;
  const tasks = decided.task ? [decided.task] : tasksOf(page);
  const targets = decided.target ? [decided.target] : targetsOf(page);
  const choices = tasks.length > 0 ? choicesOf(page, order) : [];
  const isAllDone = usualOf(page, order).length === 0;
  const hints = [isAllDone && t("choice.allDone"), task === "alts" && choices.length > MAX_PHOTOS && t("choice.max", { max: MAX_PHOTOS })];
  const choose = (change: Partial<Pick<Order, "task" | "target">>) => {
    const next = { ...order, ...change };
    onChange({ ...next, fields: usualOf(page, next) });
  };

  if (choices.length === 0) return <p className="text-13 text-foreground-secondary">{t(decided.task === "alts" ? "noPhoto" : "nothing")}</p>;

  return (
    <div className="grid grid-cols-1 gap-5">
      {tasks.length > 1 && (
        <OptionList
          type="radio"
          label={t("tasks.label")}
          options={tasks.map((value) => ({ value, label: t(`tasks.${value}`), hint: t(`taskHints.${value}`) }))}
          chosen={[task]}
          onToggle={(value) => choose({ task: value, target: value === "translate" ? targets[0] : page.locale })}
        />
      )}
      {task === "translate" && targets.length > 1 && (
        <OptionList
          type="radio"
          label={t("choice.target")}
          options={targets.map((value) => ({ value, label: content(`languages.${value}`) }))}
          chosen={[target]}
          onToggle={(value) => choose({ target: value })}
        />
      )}
      {/* The only text to write is not a choice. */}
      {(choices.length > 1 || isAllDone) && (
        <OptionList
          type="checkbox"
          label={t(task === "alts" ? "choice.photos" : "choice.texts")}
          hint={hints.filter(Boolean).join(" ")}
          isFull={isFull(order)}
          options={choices.map((value) => ({
            value,
            label: task === "alts" ? <PhotoName url={value} name={nameOf(value)} /> : nameOf(value),
            hint: task === "improve" && !isWritten(page.texts[target][value]) ? t("choice.composed") : undefined,
          }))}
          chosen={fields}
          // In the order of the page, whatever the order of the clicks.
          onToggle={(value, isChosen) => onChange({ ...order, fields: choices.filter((field) => (field === value ? isChosen : fields.includes(field))) })}
        />
      )}
    </div>
  );
}

function PhotoName({ url, name }: { url: string; name: string }) {
  return (
    <span className="flex items-center gap-3">
      <span className="relative h-12 w-16 shrink-0 overflow-hidden rounded-sm">
        <AppImage src={url} alt="" sizes="64px" />
      </span>
      {name}
    </span>
  );
}
