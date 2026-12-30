"use client";

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { TextInput } from "@/components/content/text-field";
import { AppImage } from "@/components/shared/app-image";
import { Label } from "@/components/ui/label";
import { CardFrame, type CardProps } from "./card-frame";

const ALT_TEXT = { kind: "line", max: 191 } as const;

/** A photo with its descriptions in the three languages, ready to be corrected. */
export function PhotoCard(props: CardProps) {
  const { t } = useTranslation("assistant");
  const id = useId();
  const { card, page, title, assistant } = props;
  const photo = page.photos.find(({ url }) => url === card.field);

  return (
    <CardFrame {...props} useLabel={t("use.photo")} doubtHint={t("doubts.photo")}>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,14rem)_minmax(0,1fr)]">
        <div className="relative aspect-4/3 overflow-hidden rounded-md border">
          <AppImage src={photo?.url} alt={title} sizes="(min-width: 640px) 224px, 90vw" />
        </div>
        <div className="grid grid-cols-1 content-start gap-3">
          {card.proposals.map((proposal) => {
            const { locale, value } = proposal;
            const current = photo?.alts?.[locale]?.trim();
            return (
              <div key={locale} className="grid grid-cols-1 gap-1.5">
                <Label htmlFor={`${id}-${locale}`}>{t("photo.in", { language: t(`languages.${locale}`) })}</Label>
                <TextInput
                  id={`${id}-${locale}`}
                  spec={ALT_TEXT}
                  lang={locale}
                  value={value}
                  hasHint={!!current}
                  onChange={(text) => assistant.edit(proposal.id, text)}
                />
                {current && (
                  <p id={`${id}-${locale}-hint`} className="text-xs text-foreground-secondary">
                    {t("photo.current", { text: current })}
                  </p>
                )}
              </div>
            );
          })}
          {photo && !photo.alts && <p className="text-xs text-foreground-secondary">{t("photo.replaces")}</p>}
        </div>
      </div>
    </CardFrame>
  );
}
