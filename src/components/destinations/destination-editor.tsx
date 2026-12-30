"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useTranslation } from "react-i18next";
import { AssistantPanel } from "@/components/content/assistant/assistant-panel";
import { FoldedSection } from "@/components/content/folded-section";
import { PhotoTexts } from "@/components/content/photo-texts";
import { PlacePicker } from "@/components/map/place-picker";
import { DestinationPreview } from "@/components/preview/destination-preview";
import { FormField } from "@/components/shared/form-field";
import { FormSection } from "@/components/shared/form-section";
import { ImageGalleryUploader } from "@/components/shared/image-gallery-uploader";
import { Badge } from "@/components/ui/badge";
import { DESTINATION_TEXTS, type DestinationTextField } from "@/modules/destinations/destination.texts";
import type { CreateDestinationInput, UpdateDestinationInput } from "@/modules/destinations/destination.schema";
import type { ContentLocale } from "@/modules/shared/content.schema";
import { isWritten } from "@/modules/shared/text-fields";
import { useCreateDestinationMutation, useLazyGetDestinationQuery, useUpdateDestinationMutation } from "@/store/api/destinations-api";
import type { DestinationDTO } from "@/types/entities";
import { cn } from "@/utils/cn";
import { fieldA11y } from "@/utils/validation";
import { DESTINATION, isUnreadable, toPlaceRow, type DestinationForm } from "./destination-model";
import { ExperiencesField } from "./page-form/experiences-field";
import { photoCheck } from "./page-form/page-checks";
import { PageChecks, type PageCheck } from "./page-form/page-checks-list";
import { PageEditor } from "./page-form/page-editor";
import { PageReview, type AssistantRequest } from "./page-form/page-review";
import { PageText } from "./page-form/page-text";
import { experienceFacts, useChosenExperiences } from "./page-form/use-chosen-experiences";
import { usePageForm, type PageFormApi } from "./page-form/use-page-form";
import { automaticSearchTexts } from "./search-texts";

type Api = PageFormApi<DestinationForm, DestinationDTO>;
type AssistantProps = Partial<AssistantRequest<DestinationTextField>> & { api: Api };

/** What the button next to the texts may write. The questions, the photos and Google have their own. */
const MAIN_TEXTS = ["name", "description"] as const;

/** A destination, on one page. Without `destination`: a new one. */
export function DestinationEditor({ destination }: { destination?: DestinationDTO }) {
  const { t } = useTranslation("destinations");
  const [create, creation] = useCreateDestinationMutation();
  const [update, updating] = useUpdateDestinationMutation();
  const [read] = useLazyGetDestinationQuery();
  const store = {
    create: (body: object) => create(body as CreateDestinationInput | FormData).unwrap(),
    update: (id: string, changes: object) => update({ id, changes: changes as UpdateDestinationInput | FormData }).unwrap(),
    read: (id: string) => read(id).unwrap(),
    isSaving: creation.isLoading || updating.isLoading,
  };
  const api = usePageForm(DESTINATION, destination, store, (field) => t(`fields.${field}`));
  const { form, saved } = api;
  const experiences = useChosenExperiences(form.experienceIds);

  return (
    <PageEditor
      api={api}
      list="/admin/destinations"
      newTitle={t("newTitle")}
      newDescription={t("newDescription")}
      isUnreadable={!!saved && isUnreadable(saved)}
    >
      <FormSection title={t("form.place")} className="max-w-3xl gap-5">
        <PageText api={api} field="name" label={t("fields.name")} placeholder={t("form.namePlaceholder")} required />
        <PageText api={api} field="description" label={t("fields.description")} hint={t("form.descriptionHint")} />
        <div className="justify-self-start">
          <DestinationAssistant api={api} />
        </div>
      </FormSection>
      <FormSection title={t("form.photos")}>
        <Photos api={api} />
      </FormSection>
      <FormSection title={t("form.position")} className="max-w-3xl">
        <PlacePicker
          id={api.fieldId("position")}
          label={t("form.positionLabel")}
          hint={t("form.positionHint")}
          value={form.position}
          error={api.errors.position}
          onChange={(place) => api.set("position", place && place.position)}
        />
      </FormSection>
      <FormSection title={t("form.links")} className="gap-5">
        <ExperiencesField api={api} label={t("form.experiences")} />
        <Guides destination={saved} locale={api.locale} />
      </FormSection>
      <Questions api={api} />
      <PageReview
        api={api}
        checks={<Checks api={api} />}
        preview={<Preview api={api} />}
        automaticTexts={(locale) => automaticSearchTexts(form, locale, experiences)}
        assistant={(request) => <DestinationAssistant api={api} {...request} />}
      />
    </PageEditor>
  );
}

/** The writing assistant, with what the form knows and where its suggestions go once they are accepted. */
function DestinationAssistant({ api, fields = MAIN_TEXTS, ...request }: AssistantProps) {
  const { t } = useTranslation("destinations");
  const { form, locale, setText, update } = api;
  const experiences = useChosenExperiences(form.experienceIds);
  return (
    <AssistantPanel
      {...request}
      kind="destination"
      specs={DESTINATION_TEXTS}
      fields={fields}
      labelOf={(field) => t(`fields.${field}`)}
      texts={form.texts}
      locale={locale}
      facts={experienceFacts(experiences)}
      photos={form.gallery.flatMap((item) => (item.kind === "existing" ? [{ id: item.id, url: item.url, alts: form.alts[item.id] ?? {} }] : []))}
      onAccept={setText}
      onAcceptAlt={(photo, language, text) => update(({ alts }) => ({ alts: { ...alts, [photo]: { ...alts[photo], [language]: text } } }))}
    />
  );
}

/** The photos in their order, with what each one shows. */
function Photos({ api }: { api: Api }) {
  const { t } = useTranslation("destinations");
  const { t: tx } = useTranslation("experiences");
  const { form, opened, errors, fieldId, set, update, photoLocales } = api;
  const id = fieldId("gallery");
  // The gallery says it itself as soon as it has a photo.
  const hint = form.gallery.length > 0 ? undefined : t("form.photosHint");

  return (
    <>
      <FormField id={id} label={t("form.photosLabel")} hint={hint} error={errors.gallery}>
        <ImageGalleryUploader
          id={id}
          items={form.gallery}
          onChange={(gallery) => set("gallery", gallery)}
          onUndo={form.gallery === opened.gallery ? undefined : () => set("gallery", opened.gallery)}
          describedBy={fieldA11y(id, { error: errors.gallery, hint: !!hint })["aria-describedby"]}
          renderField={({ id: photo }, index) => (
            <PhotoTexts
              locales={photoLocales}
              texts={form.alts[photo]}
              idOf={(locale) => fieldId(`gallery.${index}.${locale}`)}
              errorOf={(locale) => errors[`gallery.${index}.${locale}`]}
              onChange={(locale, text) =>
                update(({ alts }) => ({ alts: { ...alts, [photo]: { ...alts[photo], [locale]: text } } }), `gallery.${index}.${locale}`)
              }
            />
          )}
        />
      </FormField>
      {/* Only a photo that is already saved can be looked at. */}
      {form.gallery.some(({ kind }) => kind === "existing") && (
        <div className="justify-self-start">
          <DestinationAssistant api={api} fields={[]} task="alts" label={tx("form.photos.suggest")} />
        </div>
      )}
    </>
  );
}

/** The travel guides about the destination, only to be read: a guide chooses its destination itself. */
function Guides({ destination, locale }: { destination?: DestinationDTO; locale: ContentLocale }) {
  const { t } = useTranslation("destinations");
  const { t: tContent } = useTranslation("content");
  const link = "rounded-sm underline underline-offset-4 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40";
  if (!destination) return null;

  return (
    <div className="grid grid-cols-1 gap-1.5">
      <h3 className="text-13 font-medium">{t("form.guides")}</h3>
      {destination.guides.length > 0 ? (
        <ul className="grid grid-cols-1">
          {destination.guides.map(({ id, names, published }) => (
            <li key={id} className="flex flex-wrap items-center gap-x-2.5 px-2 text-13">
              <Link href={`/admin/blogs/${id}/edit`} className={cn(link, "flex min-h-9 items-center touch:min-h-11")}>
                {names[locale]}
              </Link>
              {!published && <Badge variant="muted">{tContent("publishing.draft")}</Badge>}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-13 text-foreground-secondary">{t("form.noGuide")}</p>
      )}
      <p className="text-xs text-muted-foreground">
        {t("form.guidesHint")}{" "}
        <Link href="/admin/blogs/new" className={link}>
          {t("form.writeGuide")}
        </Link>
      </p>
    </div>
  );
}

function Questions({ api }: { api: Api }) {
  const { t } = useTranslation("destinations");
  const { t: tx } = useTranslation("experiences");
  const { faq } = api.form.texts[api.locale];
  return (
    <FoldedSection title={t("fields.faq")} hint={t("form.faqHint")} count={faq.filter((question) => isWritten([question])).length}>
      <PageText api={api} field="faq" label={tx("form.labels.faq")} />
      <div className="justify-self-start">
        <DestinationAssistant api={api} fields={["faq"]} task="faq" label={tx("form.suggestQuestions")} />
      </div>
    </FoldedSection>
  );
}

function Checks({ api }: { api: Api }) {
  const { t } = useTranslation("destinations");
  const { gallery, alts, position, experienceIds } = api.form;
  const isDone = { position: position !== null, experiences: experienceIds.length > 0 };
  const advice = (["position", "experiences"] as const).map((id): PageCheck => ({
    path: id === "position" ? "position" : "experienceIds",
    isDone: isDone[id],
    label: t(isDone[id] ? `checks.done.${id}` : `checks.${id}`),
  }));
  const photos = photoCheck(
    gallery.length,
    api.locale,
    (index, locale) => !!alts[gallery[index].id]?.[locale]?.trim(),
    (index, locale) => `gallery.${index}.${locale}`,
  );
  return <PageChecks api={api} advice={advice} photos={photos} />;
}

function Preview({ api: { form, saved, locale } }: { api: Api }) {
  const row = useMemo(() => toPlaceRow(form, saved), [form, saved]);
  return <DestinationPreview row={row} locale={locale} />;
}
