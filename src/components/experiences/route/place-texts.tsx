"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { TextField } from "@/components/content/text-field";
import { Button } from "@/components/ui/button";
import type { MapStop } from "@/modules/experiences/map.schema";
import type { ContentLocale } from "@/modules/shared/content.schema";
import type { TextSpec } from "@/modules/shared/text-fields";
import { ownText, stopName } from "../map/stops";

/** The limits of the API. */
const NAME: TextSpec = { kind: "line", max: 120 };
const DESCRIPTION: TextSpec = { kind: "text", max: 1000 };

type PlaceTextsProps = {
  /** The two fields are `<id>.name` and `<id>.description`. */
  id: string;
  stop: MapStop;
  locale: ContentLocale;
  onRename: (name: string) => void;
  onDescribe: (text: string) => void;
  onClose: () => void;
};

/** Name and description of a place, in the language being written. A place always keeps a name. */
export function PlaceTexts({ id, stop, locale, onRename, onDescribe, onClose }: PlaceTextsProps) {
  const { t } = useTranslation("route");
  const [name, setName] = useState(() => stopName(stop, locale));

  const rename = (typed: string) => {
    setName(typed);
    if (typed.trim()) onRename(typed);
  };

  return (
    <div
      className="grid gap-3 border-t p-3"
      onKeyDown={(event) => {
        const isDone = event.key === "Escape" || (event.key === "Enter" && event.target instanceof HTMLInputElement);
        if (!isDone) return;
        event.preventDefault();
        event.stopPropagation();
        onClose();
      }}
    >
      <TextField
        id={`${id}.name`}
        label={t("place.name")}
        spec={NAME}
        value={name}
        onChange={(value) => rename(value as string)}
        lang={locale}
        error={name.trim() ? undefined : t("search.nameFirst")}
      />
      <TextField
        id={`${id}.description`}
        label={t("place.description")}
        hint={t("place.descriptionHint")}
        spec={DESCRIPTION}
        value={ownText(stop, locale)}
        onChange={(value) => onDescribe(value as string)}
        lang={locale}
        // Without a translation, the page shows the English one.
        placeholder={locale === "en" ? undefined : stop.description}
        rows={2}
      />
      <Button type="button" variant="outline" size="sm" className="justify-self-start" onClick={onClose}>
        {t("place.done")}
      </Button>
    </div>
  );
}
