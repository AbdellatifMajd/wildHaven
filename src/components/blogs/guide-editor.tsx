"use client";

import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { AssistantPanel } from "@/components/content/assistant/assistant-panel";
import { FoldedSection } from "@/components/content/folded-section";
import { ExperiencesField } from "@/components/destinations/page-form/experiences-field";
import { photoCheck } from "@/components/destinations/page-form/page-checks";
import { PageChecks, type PageCheck } from "@/components/destinations/page-form/page-checks-list";
import { PageEditor } from "@/components/destinations/page-form/page-editor";
import { nameIn } from "@/components/destinations/page-form/page-model";
import { PageReview, type AssistantRequest } from "@/components/destinations/page-form/page-review";
import { PageText } from "@/components/destinations/page-form/page-text";
import { experienceFacts, useChosenExperiences } from "@/components/destinations/page-form/use-chosen-experiences";
import { usePageForm, type PageFormApi } from "@/components/destinations/page-form/use-page-form";
import { GuidePreview } from "@/components/preview/guide-preview";
import { FormField } from "@/components/shared/form-field";
import { FormSection } from "@/components/shared/form-section";
import { ImageUploader } from "@/components/shared/image-uploader";
import { localizeName } from "@/components/site/place";
import type { CreateBlogBody, UpdateBlogBody } from "@/modules/blogs/blog.schema";
import { GUIDE_TEXTS, type GuideTextField } from "@/modules/blogs/guide.texts";
import type { ContentLocale } from "@/modules/shared/content.schema";
import { isWritten } from "@/modules/shared/text-fields";
import { useCreateBlogMutation, useLazyGetBlogQuery, useUpdateBlogMutation } from "@/store/api/blogs-api";
import { useGetDestinationsQuery } from "@/store/api/destinations-api";
import { useGetTeamQuery } from "@/store/api/team-api";
import type { BlogDTO } from "@/types/entities";
import { ChoiceField } from "./choice-field";
import { GuideIdeas } from "./guide-ideas";
import { GUIDE, isUnreadable, toGuideRow, withCover, type GuideForm } from "./guide-model";
import { GuidePeople, isNamed } from "./guide-people";
import { automaticSearchTexts } from "./search-texts";

type Api = PageFormApi<GuideForm, BlogDTO>;
type AssistantProps = Partial<AssistantRequest<GuideTextField>> & { api: Api };

/** What the button next to the texts may write. The questions, the photo and Google have their own. */
const MAIN_TEXTS = ["title", "summary", "content"] as const;

/** A travel guide, on one page. Without `guide`: a new one. */
export function GuideEditor({ guide }: { guide?: BlogDTO }) {
  const { t } = useTranslation("blogs");
  const [create, creation] = useCreateBlogMutation();
  const [update, updating] = useUpdateBlogMutation();
  const [read] = useLazyGetBlogQuery();
  const store = {
    create: (body: object) => create(body as CreateBlogBody | FormData).unwrap(),
    update: (id: string, changes: object) => update({ id, changes: changes as UpdateBlogBody | FormData }).unwrap(),
    read: (id: string) => read(id).unwrap(),
    isSaving: creation.isLoading || updating.isLoading,
  };
  const api = usePageForm(GUIDE, guide, store, (field) => t(`fields.${field}`));
  const { form, saved } = api;

  return (
    <PageEditor
      api={api}
      list="/admin/blogs"
      newTitle={t("newTitle")}
      newDescription={t("newDescription")}
      isUnreadable={!!saved && isUnreadable(saved)}
    >
      <Texts api={api} />
      <FormSection title={t("form.cover")} className="max-w-3xl gap-5">
        <Cover api={api} />
      </FormSection>
      <FormSection title={t("form.links")} className="gap-5">
        <DestinationChoice api={api} />
        <ExperiencesField api={api} label={t("form.experiences")} />
      </FormSection>
      <FormSection title={t("people.title")} description={t("people.description")} className="max-w-3xl">
        <GuidePeople api={api} />
      </FormSection>
      <Questions api={api} />
      <PageReview
        api={api}
        checks={<Checks api={api} />}
        preview={<Preview api={api} />}
        automaticTexts={(locale) => automaticSearchTexts(form, locale)}
        assistant={(request) => <GuideAssistant api={api} {...request} />}
      />
    </PageEditor>
  );
}

function Texts({ api }: { api: Api }) {
  const { t } = useTranslation("blogs");
  const { form, saved, locale, update, goTo } = api;
  const path = `texts.${locale}.title`;

  const start = (titles: Record<ContentLocale, string>) => {
    update(
      ({ texts }) => ({
        texts: { en: { ...texts.en, title: titles.en }, fr: { ...texts.fr, title: titles.fr }, es: { ...texts.es, title: titles.es } },
      }),
      path,
    );
    goTo(path);
  };

  return (
    <FormSection title={t("form.guide")} className="max-w-3xl gap-5">
      <PageText api={api} field="title" label={t("fields.title")} hint={t("form.titleHint")} required />
      {!saved && !nameIn(form.texts, "title") && <GuideIdeas locale={locale} onChoose={start} />}
      <PageText api={api} field="summary" label={t("fields.summary")} hint={t("form.summaryHint")} rows={3} />
      <PageText api={api} field="content" label={t("fields.content")} hint={t("form.contentHint")} />
      <div className="justify-self-start">
        <GuideAssistant api={api} />
      </div>
    </FormSection>
  );
}

/** The writing assistant, with what the form knows and where its suggestions go once they are accepted. */
function GuideAssistant({ api, fields = MAIN_TEXTS, ...request }: AssistantProps) {
  const { t } = useTranslation("blogs");
  const { data: destinations = [] } = useGetDestinationsQuery();
  const { form, locale, setText } = api;
  const { texts, cover } = form;
  const experiences = useChosenExperiences(form.experienceIds);
  const destination = destinations.find(({ id }) => id === form.destinationId);

  return (
    <AssistantPanel
      {...request}
      kind="guide"
      specs={GUIDE_TEXTS}
      fields={fields}
      labelOf={(field) => t(`fields.${field}`)}
      texts={texts}
      locale={locale}
      facts={[...(destination ? [`Destination: ${destination.name}`] : []), ...experienceFacts(experiences)]}
      // Only a photo that is already saved can be looked at.
      photos={
        cover?.kind === "existing"
          ? [{ id: cover.url, url: cover.url, alts: { en: texts.en.coverAlt, fr: texts.fr.coverAlt, es: texts.es.coverAlt } }]
          : []
      }
      onAccept={setText}
      onAcceptAlt={(_photo, language, text) => setText(language, "coverAlt", text)}
    />
  );
}

function Cover({ api }: { api: Api }) {
  const { t } = useTranslation("blogs");
  const { t: tx } = useTranslation("experiences");
  const { form, locale, errors, fieldId, update } = api;
  const id = fieldId("cover");

  return (
    <>
      <FormField id={id} label={t("form.coverLabel")} hint={t("form.coverHint")} error={errors.cover}>
        <ImageUploader
          id={id}
          value={form.cover}
          alt={form.texts[locale].coverAlt.trim() || t("form.cover")}
          describedBy={`${id}-hint`}
          onChange={(cover) => update((current) => withCover(current, cover), "cover")}
        />
      </FormField>
      {form.cover && <PageText api={api} field="coverAlt" label={tx("form.photos.description")} />}
      {form.cover?.kind === "existing" && (
        <div className="justify-self-start">
          <GuideAssistant api={api} fields={[]} task="alts" label={tx("form.photos.suggest")} />
        </div>
      )}
    </>
  );
}

function DestinationChoice({ api }: { api: Api }) {
  const { t } = useTranslation("blogs");
  const { data: destinations } = useGetDestinationsQuery();
  const { form, locale, errors, fieldId, set } = api;
  const chosen = destinations?.find(({ id }) => id === form.destinationId);

  return (
    <div className="max-w-3xl">
      <ChoiceField
        id={fieldId("destinationId")}
        label={t("form.destination")}
        hint={chosen && !chosen.published ? t("form.destinationDraft") : t("form.destinationHint")}
        error={errors.destinationId}
        options={destinations?.map((destination) => ({ id: destination.id, name: localizeName(destination, locale).name }))}
        none={t("form.noDestination")}
        value={form.destinationId}
        onChange={(destinationId) => set("destinationId", destinationId)}
      />
    </div>
  );
}

function Questions({ api }: { api: Api }) {
  const { t } = useTranslation("blogs");
  const { t: tx } = useTranslation("experiences");
  const { faq } = api.form.texts[api.locale];
  return (
    <FoldedSection title={t("fields.faq")} hint={t("form.faqHint")} count={faq.filter((question) => isWritten([question])).length}>
      <PageText api={api} field="faq" label={tx("form.labels.faq")} />
      <div className="justify-self-start">
        <GuideAssistant api={api} fields={["faq"]} task="faq" label={tx("form.suggestQuestions")} />
      </div>
    </FoldedSection>
  );
}

function Checks({ api }: { api: Api }) {
  const { t } = useTranslation("blogs");
  const { form, locale } = api;
  const { texts, cover } = form;
  const advice = [
    { id: "summary", path: `texts.${locale}.summary`, isDone: isWritten(texts[locale].summary) },
    { id: "cover", path: "cover", isDone: cover !== null },
    { id: "links", path: "destinationId", isDone: form.destinationId !== null || form.experienceIds.length > 0 },
    { id: "writer", path: "writerId", isDone: form.writerId !== null },
  ] as const;
  const photos = photoCheck(
    cover ? 1 : 0,
    locale,
    (_index, language) => isWritten(texts[language].coverAlt),
    (_index, language) => `texts.${language}.coverAlt`,
  );
  return (
    <PageChecks
      api={api}
      advice={advice.map((check): PageCheck => ({ ...check, label: t(check.isDone ? `checks.done.${check.id}` : `checks.${check.id}`) }))}
      photos={photos}
    />
  );
}

function Preview({ api: { form, saved, locale } }: { api: Api }) {
  const { data: destinations } = useGetDestinationsQuery();
  const { data: team } = useGetTeamQuery();
  const [now] = useState(() => new Date().toISOString());
  const row = useMemo(() => toGuideRow(form, saved, now), [form, saved, now]);
  const named = (id: string | null) => team?.find((member) => member.id === id && isNamed(member)) ?? null;
  return <GuidePreview row={row} writer={named(form.writerId)} reviewer={named(form.reviewerId)} locale={locale} destinations={destinations} />;
}
