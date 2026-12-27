"use client";

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

/** Every tab, in display order. A form shows `DEFAULT_TABS` unless it passes `tabs`. */
export const FORM_TABS = ["general", "program", "map", "images", "seo", "translations"] as const;
export type FormTab = (typeof FORM_TABS)[number];
export const DEFAULT_TABS: readonly FormTab[] = ["general", "images", "seo"];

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
  /** Tabs shown, in order (default: General / Images / SEO). */
  tabs?: readonly FormTab[];
  panels: Partial<Record<FormTab, ReactNode>>;
};

/**
 * Tabs (General / [Program] / [Map] / Images / SEO / [Translations]) of one single form. Every panel stays mounted and is
 * hidden with CSS, so switching tabs never resets fields, the editor, the selected
 * files or the image order. Navigation is never blocked by an invalid field.
 */
export function FormTabs({ value, onValueChange, errors, fieldTabs, tabs = DEFAULT_TABS, panels }: FormTabsProps) {
  const { t } = useTranslation();
  const invalidTabs = tabsWithErrors(fieldTabs, errors);

  const handleChange = (next: string) => {
    const tab = tabs.find((item) => item === next);
    if (tab) onValueChange(tab);
  };

  return (
    <Tabs value={value} onValueChange={handleChange} className="pb-4">
      <TabsList
        aria-label={t("formTabs.label")}
        // On a phone the tabs scroll sideways; the line under them is a shadow, as a border would be cut off.
        className="sticky top-0 z-10 -mx-(--page-px) overflow-x-auto border-b-0 bg-background px-(--page-px) pb-px inset-shadow-[0_-1px_var(--border)] [scrollbar-width:none]"
      >
        {tabs.map((tab) => (
          <TabsTrigger key={tab} value={tab} className="whitespace-nowrap focus-visible:ring-inset">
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
      {tabs.map((tab) => (
        <TabsContent key={tab} value={tab} forceMount className="@container pt-4">
          {panels[tab]}
        </TabsContent>
      ))}
    </Tabs>
  );
}
