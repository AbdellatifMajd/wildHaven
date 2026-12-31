"use client";

import { Activity, useEffect, useLayoutEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";
import { DraftCopyNotice } from "@/components/content/draft-copy-notice";
import { FormBar } from "@/components/content/form-bar";
import { LeaveGuard } from "@/components/content/leave-guard";
import { NewerVersionNotice } from "@/components/content/newer-version-notice";
import { StepBar } from "@/components/content/step-bar";
import { Button } from "@/components/ui/button";
import { useDraftCopy } from "@/hooks/use-draft-copy";
import { useFormLanguages } from "@/hooks/use-form-languages";
import type { ContentLocale } from "@/modules/shared/content.schema";
import type { ExperienceDTO } from "@/types/entities";
import { RouteStep } from "../route/route-step";
import { useTracing } from "../route/use-tracing";
import { addressChange } from "./address";
import { EXPERIENCE_STEPS, placeOf, type ExperienceStep } from "./checks";
import { EditorTop } from "./editor-top";
import { EssentialsStep } from "./essentials-step";
import type { ExperienceForm } from "./model";
import { recapOf } from "./recap";
import { ReviewStep } from "./review-step";
import { SaveQuestions, type SaveQuestion } from "./save-questions";
import { useExperienceForm, type SaveIntent } from "./use-experience-form";
import { useStep } from "./use-step";

/** An experience in three steps, open at any time and in any order. Without `experience`: a new one. */
export function ExperienceEditor({ experience }: { experience?: ExperienceDTO }) {
  const { t, i18n } = useTranslation("experiences");
  const router = useRouter();
  const [step, openStep] = useStep();
  const languages = useFormLanguages();
  const { locale, showLocale } = languages;
  const [searchLocale, setSearchLocale] = useState<ContentLocale | null>(null);
  const [question, setQuestion] = useState<SaveQuestion | null>(null);
  const [isOpening, startOpening] = useTransition();

  const show = (path: string, form: ExperienceForm, isWrong: boolean) => {
    const place = placeOf(path, form, locale, isWrong);
    if (place.writing !== locale) showLocale(place.writing);
    if (place.photo) languages.showPhotoLocale(place.photo);
    if (place.search) setSearchLocale(place.search);
    openStep(place.step);
  };
  const editor = useExperienceForm(experience, locale, show);
  const { form, saved, errors, isDirty, fieldId, validate, save, restart } = editor;
  const tracing = useTracing(editor);
  const api = { ...editor, ...languages, tracing };
  const isBusy = editor.isSaving || isOpening || tracing.isFinishing;
  const isOnline = !!saved?.published;
  const address = addressChange(form, saved);

  const copy = useDraftCopy(`experience:${saved?.id ?? "new"}`, editor);

  // Pages stay mounted: a question left open would still cover the screen when the page comes back.
  useLayoutEffect(() => () => setQuestion(null), []);

  /** The form as it is once the last paths have arrived. */
  const latestSave = useRef(save);
  useEffect(() => {
    latestSave.current = save;
  });
  const saveWithPaths = async (intent: SaveIntent = "keep", change?: Partial<ExperienceForm>) => {
    if (!validate(intent, { ...form, ...change })) return null;
    await tracing.finish();
    return latestSave.current(intent, change);
  };

  const focusStep = (id: ExperienceStep) => document.getElementById(fieldId(`step-${id}`))?.focus({ preventScroll: true });

  const changeStep = (next: ExperienceStep) => {
    flushSync(() => {
      openStep(next);
      showLocale(null);
    });
    focusStep(next);
  };

  /** Saves and stays here; an experience that has just been created opens on its own page, at the same step. */
  const saveHere = async (intent: SaveIntent, change?: Partial<ExperienceForm>) => {
    setQuestion(null);
    const result = await saveWithPaths(intent, change);
    if (!result || saved) return;
    copy.drop();
    startOpening(() => {
      router.replace(`/admin/experiences/${result.id}/edit?step=${step}`);
      restart();
    });
  };

  const askToPublish = () => validate("publish") && setQuestion("publish");

  /** The address that visitors know never changes without a question. */
  const askAddress = () => validate("keep") && setQuestion("address");
  const saveChanges = () => (isOnline && address ? askAddress() : void saveHere("keep"));

  const saveAndLeave = async () => {
    if (isOnline && address) {
      askAddress();
      return false;
    }
    const result = await saveWithPaths();
    if (result && !saved) {
      copy.drop();
      restart();
    }
    return result !== null;
  };

  const problemsIn = (id: ExperienceStep) => Object.keys(errors).filter((path) => placeOf(path, form, locale, true).step === id).length;
  const content: Record<ExperienceStep, ReactNode> = {
    essentials: <EssentialsStep api={api} />,
    route: <RouteStep api={api} />,
    review: <ReviewStep api={api} searchLocale={searchLocale ?? locale} onSearchLocaleChange={setSearchLocale} />,
  };
  const nextStep = EXPERIENCE_STEPS[EXPERIENCE_STEPS.indexOf(step) + 1];

  return (
    <>
      <LeaveGuard
        isDirty={isDirty}
        onSave={saveAndLeave}
        onDiscard={() => restart(saved)}
        // One version only: saving a page that is online publishes it.
        saveLabel={isOnline ? t("form.actions.publishAndLeave") : undefined}
      />
      <DraftCopyNotice copy={copy} />
      <NewerVersionNotice newer={editor.newer} />
      <EditorTop api={api} />
      <StepBar
        label={t("form.steps.label")}
        steps={EXPERIENCE_STEPS.map((id) => ({ id, label: t(`form.steps.${id}`), problems: problemsIn(id) }))}
        value={step}
        onChange={changeStep}
      />
      <Steps content={content} step={step} idOf={(id) => fieldId(`step-${id}`)} isBusy={isBusy || editor.newer.isReading} />

      <FormBar status={tracing.isFinishing ? t("form.state.tracing") : isBusy ? t("form.state.saving") : isDirty ? t("form.state.unsaved") : saved && t("form.state.saved")}>
        {!isOnline && (
          <Button type="button" variant="outline" disabled={isBusy} onClick={() => void saveHere("keep")}>
            {t("form.actions.saveDraft")}
          </Button>
        )}
        {nextStep ? (
          <Button type="button" variant={isOnline ? "outline" : "default"} onClick={() => changeStep(nextStep)}>
            {t("form.actions.continue")}
          </Button>
        ) : (
          isOnline && (
            <Button type="button" variant="outline" disabled={isBusy} onClick={() => setQuestion("unpublish")}>
              {t("form.actions.unpublish")}
            </Button>
          )
        )}
        {isOnline && (
          <Button type="button" isLoading={isBusy} onClick={saveChanges}>
            {t("form.actions.publishChanges")}
          </Button>
        )}
        {!isOnline && !nextStep && (
          <Button type="button" isLoading={isBusy} onClick={askToPublish}>
            {t("form.actions.publish")}
          </Button>
        )}
      </FormBar>

      <SaveQuestions
        question={question}
        recap={recapOf(form, locale, t, i18n.language)}
        address={address}
        onClose={() => setQuestion(null)}
        onPublish={() => void saveHere("publish")}
        onUnpublish={() => void saveHere("unpublish")}
        onChangeAddress={() => void saveHere("keep")}
        onKeepAddress={form.type === saved?.type ? () => void saveHere("keep", { slug: saved?.slug }) : undefined}
      />
    </>
  );
}

type StepsProps = {
  content: Record<ExperienceStep, ReactNode>;
  step: ExperienceStep;
  idOf: (step: ExperienceStep) => string;
  isBusy: boolean;
};

/**
 * A step is drawn at its first visit, then stays mounted: what was unfolded or being chosen is
 * found again. While the form is saved, or its page read again, nothing can be typed: it starts
 * again from what is stored.
 */
function Steps({ content, step, idOf, isBusy }: StepsProps) {
  const { t } = useTranslation("experiences");
  const [visited, setVisited] = useState<readonly ExperienceStep[]>([step]);
  if (!visited.includes(step)) setVisited([...visited, step]);

  // A step starts at its top; `goTo` then moves to a field.
  useLayoutEffect(() => {
    document.getElementById("main-content")?.scrollTo({ top: 0 });
  }, [step]);

  return EXPERIENCE_STEPS.filter((id) => visited.includes(id)).map((id) => (
    <Activity key={id} mode={id === step ? "visible" : "hidden"}>
      <section id={idOf(id)} tabIndex={-1} aria-label={t(`form.steps.${id}`)} inert={isBusy} className="outline-none">
        {content[id]}
      </section>
    </Activity>
  ));
}
