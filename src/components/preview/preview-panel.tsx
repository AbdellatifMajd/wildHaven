"use client";

import { useDeferredValue, useMemo, useState } from "react";
import { CircleAlert, Eye, Maximize2, Monitor, Smartphone } from "lucide-react";
import { useTranslation } from "react-i18next";
import { WRITING_LOCALES } from "@/components/content/language-tabs";
import { EmptyState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useMediaQuery } from "@/hooks/use-media-query";
import type { ContentLocale } from "@/modules/shared/content.schema";
import { useGetSettingsQuery } from "@/store/api/settings-api";
import { whatsappNumbers } from "@/utils/phone";
import type { PageMessage, PreviewPage } from "./message";
import { PreviewFrame, type Device } from "./preview-frame";
import type { Progress } from "./progress";
import { Segments } from "./segments";

/** Below this width the preview has the whole screen, on demand: it would be unreadable inside a form. */
const SMALL_SCREEN = "(max-width: 767px)";

type PreviewPanelProps = {
  page: PreviewPage;
  /** Language being written: shown first, and again each time it changes. */
  locale: ContentLocale;
  progress: (locale: ContentLocale) => Progress;
};

/** The numbers of the site, for the buttons of the page. */
function useWhatsappNumbers() {
  const { data } = useGetSettingsQuery();
  return useMemo(() => (data ? whatsappNumbers(data.whatsapp, data.whatsapp2) : []), [data]);
}

/** The language shown: the one being written, until another one is chosen here. */
function useShownLocale(writing: ContentLocale) {
  const [choice, setChoice] = useState({ writing, shown: writing });
  const shown = choice.writing === writing ? choice.shown : writing;
  return [shown, (locale: ContentLocale) => setChoice({ writing, shown: locale })] as const;
}

/**
 * The public page of a content being written, before anything is saved: on a phone or a computer,
 * in the three languages. It has no title of its own: the form around it gives one.
 */
export function PreviewPanel({ page: latest, locale: writing, progress }: PreviewPanelProps) {
  const { t } = useTranslation("preview");
  const { t: tContent } = useTranslation("content");
  const isSmall = useMediaQuery(SMALL_SCREEN);
  const whatsapp = useWhatsappNumbers();
  const [locale, setLocale] = useShownLocale(writing);
  const [device, setDevice] = useState<Device>("phone");
  const [isFull, setIsFull] = useState(false);
  // Typing comes first, the preview follows.
  const page = useDeferredValue(latest);
  const message = useMemo<PageMessage>(() => ({ type: "preview-page", locale, whatsapp, page }), [locale, whatsapp, page]);

  const name = page.kind === "destination" ? page.row.name : page.row.title;
  if (!name.trim()) return <EmptyState icon={Eye} title={t("empty.title")} description={t("empty.description")} />;

  const state = progress(locale);
  const languages = (
    <Segments
      label={t("language")}
      segments={WRITING_LOCALES.map((value) => ({ value, label: tContent(`languages.${value}`), lang: value }))}
      value={locale}
      onChange={setLocale}
    />
  );
  const devices = (
    <Segments
      label={t("device")}
      segments={[
        { value: "phone", label: t("devices.phone"), icon: Smartphone },
        { value: "computer", label: t("devices.computer"), icon: Monitor },
      ]}
      value={device}
      onChange={setDevice}
    />
  );
  const missing = (
    <p role="status" className="flex items-center gap-1.5 text-13 font-medium empty:hidden">
      {state !== "whole" && (
        <>
          <CircleAlert className="size-4 shrink-0 text-warning" aria-hidden="true" />
          {t(`progress.${state}.${locale}`)}
        </>
      )}
    </p>
  );

  return (
    <div className="grid min-w-0 gap-3">
      {isSmall ? (
        <Button variant="outline" className="w-full" onClick={() => setIsFull(true)}>
          <Eye aria-hidden="true" />
          {t("open")}
        </Button>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            {devices}
            {languages}
            <Button variant="outline" className="ml-auto" onClick={() => setIsFull(true)}>
              <Maximize2 aria-hidden="true" />
              {t("fullScreen")}
            </Button>
          </div>
          {missing}
          <PreviewFrame message={message} device={device} className="h-[min(46rem,78dvh)] rounded-md border" />
          <p className="text-13 text-muted-foreground">{t("hint")}</p>
        </>
      )}
      <Dialog open={isFull} onOpenChange={setIsFull}>
        <DialogContent
          closeLabel={t("close")}
          // Not the first button of a choice, which would look chosen.
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            if (event.currentTarget instanceof HTMLElement) event.currentTarget.focus();
          }}
          className="top-0 left-0 h-dvh max-h-none w-full translate-x-0 translate-y-0 rounded-none border-0 sm:max-w-none"
        >
          <div className="grid shrink-0 gap-2 border-b py-2.5 pr-14 pl-3 sm:pl-5">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <DialogTitle>{t("label")}</DialogTitle>
              {!isSmall && devices}
              {languages}
            </div>
            <DialogDescription className="sr-only">{t("hint")}</DialogDescription>
            {missing}
          </div>
          <PreviewFrame message={message} device={isSmall ? "phone" : device} className="flex-1" />
        </DialogContent>
      </Dialog>
    </div>
  );
}
