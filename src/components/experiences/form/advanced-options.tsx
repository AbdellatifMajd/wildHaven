"use client";

import Link from "next/link";
import { useTranslation } from "react-i18next";
import { FoldedSection } from "@/components/content/folded-section";
import { FormField } from "@/components/shared/form-field";
import { ImageUploader } from "@/components/shared/image-uploader";
import { Input } from "@/components/ui/input";
import { slugify } from "@/lib/slugify";
import { useGetExperiencesQuery } from "@/store/api/experiences-api";
import { newImageBytes } from "@/types/images";
import { SITE_URL } from "@/utils/site-url";
import { fieldA11y } from "@/utils/validation";
import { addressChange, nextPath, wasOnline } from "./address";
import { InternalPrices } from "./internal-prices";
import { toAddress, typeOf } from "./model";
import type { ExperienceFormApi } from "./use-experience-form";

type FieldProps = { api: ExperienceFormApi };

/** What the form decides well by itself, for those who want to change it. */
export function AdvancedOptions({ api }: FieldProps) {
  const { t } = useTranslation("experiences");
  return (
    <FoldedSection title={t("form.advanced.title")} hint={t("form.advanced.hint")}>
      <div className="grid max-w-3xl grid-cols-1 gap-6">
        <AddressField api={api} />
        <SharePhotoField api={api} />
        <PlaceInLists api={api} />
        <InternalPrices api={api} />
      </div>
    </FoldedSection>
  );
}

/** The end of the address. It is made valid while it is typed, and shown whole. */
function AddressField({ api: { form, saved, errors, fieldId, set } }: FieldProps) {
  const { t } = useTranslation("experiences");
  const id = fieldId("slug");
  const change = addressChange(form, saved);
  const rule = wasOnline(saved) ? "online" : saved ? "draft" : "automatic";
  const note = change ? t("form.address.willChange", change) : t(`form.address.${rule}`);

  /** An address that was refused keeps its error until it is another one. */
  const complete = () => {
    const address = slugify(form.slug);
    if (address !== form.slug) set("slug", address);
  };

  return (
    <FormField
      id={id}
      label={t("form.address.label")}
      error={errors.slug}
      hint={
        <>
          <span className="block break-all text-foreground-secondary">{`${SITE_URL.replace(/^https?:\/\//, "")}${nextPath(form, saved)}`}</span>
          <span className="mt-0.5 block">{note}</span>
        </>
      }
    >
      <Input
        {...fieldA11y(id, { error: errors.slug, hint: true })}
        value={form.slug}
        maxLength={191}
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        onChange={(event) => set("slug", toAddress(event.target.value))}
        onBlur={complete}
      />
    </FormField>
  );
}

function SharePhotoField({ api: { form, errors, fieldId, set } }: FieldProps) {
  const { t } = useTranslation("experiences");
  const id = fieldId("ogImage");
  return (
    <FormField id={id} label={t("form.sharePhoto.label")} hint={t("form.sharePhoto.hint")} error={errors.ogImage}>
      <ImageUploader
        id={id}
        value={form.ogImage}
        onChange={(image) => set("ogImage", image)}
        alt={t("form.sharePhoto.label")}
        reservedBytes={newImageBytes(form.gallery)}
        describedBy={`${id}-hint`}
      />
    </FormField>
  );
}

/** Its place among the experiences of the same kind. Nothing is said before the others are known. */
function PlaceInLists({ api: { form, saved } }: FieldProps) {
  const { t } = useTranslation("experiences");
  const { data: experiences } = useGetExperiencesQuery();
  const kind = typeOf(form);
  const sameKind = experiences?.filter((other) => other.type === kind) ?? [];
  const place = sameKind.findIndex((other) => other.id === saved?.id) + 1;

  if (saved && place === 0) return null;
  return (
    <div className="grid gap-1">
      <p className="text-13 font-medium">{t("form.place.label")}</p>
      <p className="text-xs text-muted-foreground">
        {saved ? t(`form.place.${kind}`, { place, total: sameKind.length }) : t("form.place.new")}{" "}
        <Link href="/admin/experiences?order=1" className="rounded-sm underline underline-offset-4 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40">
          {t("form.place.change")}
        </Link>
      </p>
      <p className="text-xs text-muted-foreground">{t("form.place.home")}</p>
    </div>
  );
}
