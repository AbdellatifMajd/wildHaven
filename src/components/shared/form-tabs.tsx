"use client";

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const FORM_TABS = ["general", "images", "seo"] as const;
export type FormTab = (typeof FORM_TABS)[number];

/** Tab holding each field of a form. */
export type FieldTabs = Readonly<Record<string, FormTab>>;

export function tabsWithErrors(fieldTabs: FieldTabs, errors: object): Set<FormTab> {
  const tabs = Object.keys(errors).map((field) => fieldTabs[field]);
  return new Set(tabs.filter((tab) => tab !== undefined));
}

/** First tab (in display order) holding an invalid field. */
export function firstTabWithError(fieldTabs: FieldTabs, errors: object): FormTab | undefined {
  const tabs = tabsWithErrors(fieldTabs, errors);
  return FORM_TABS.find((tab) => tabs.has(tab));
}

type FormTabsProps = {
  value: FormTab;
  onValueChange: (tab: FormTab) => void;
  /** Field errors of the whole form (client or backend). */
  errors: object;
  fieldTabs: FieldTabs;
  panels: Record<FormTab, ReactNode>;
};

/**
 * General / Images / SEO tabs of one single form. Every panel stays mounted and is
 * hidden with CSS, so switching tabs never resets fields, the editor, the selected
 * files or the image order. Navigation is never blocked by an invalid field.
 */
export function FormTabs({ value, onValueChange, errors, fieldTabs, panels }: FormTabsProps) {
  const { t } = useTranslation();
  const invalidTabs = tabsWithErrors(fieldTabs, errors);

  const handleChange = (next: string) => {
    const tab = FORM_TABS.find((item) => item === next);
    if (tab) onValueChange(tab);
  };

  return (
    <Tabs value={value} onValueChange={handleChange} className="pb-6">
      <TabsList
        aria-label={t("formTabs.label")}
        className="sticky top-0 z-10 -mx-(--page-px) bg-background px-(--page-px)"
      >
        {FORM_TABS.map((tab) => (
          <TabsTrigger key={tab} value={tab}>
            {t(`formTabs.${tab}`)}
            {invalidTabs.has(tab) && (
              <>
                <span className="size-1.5 rounded-full bg-destructive" aria-hidden="true" />
                <span className="sr-only">({t("formTabs.hasErrors")})</span>
              </>
            )}
          </TabsTrigger>
        ))}
      </TabsList>
      {FORM_TABS.map((tab) => (
        <TabsContent key={tab} value={tab} forceMount className="@container max-w-4xl pt-5">
          {panels[tab]}
        </TabsContent>
      ))}
    </Tabs>
  );
}
