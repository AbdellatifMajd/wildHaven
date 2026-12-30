"use client";

import { TextField, type TextFieldProps } from "@/components/content/text-field";
import type { FieldOf, PageForm, SavedPage } from "./page-model";
import type { PageFormApi } from "./use-page-form";

type PageTextProps<F extends PageForm, D extends SavedPage> = Pick<TextFieldProps, "label" | "hint" | "placeholder" | "required" | "rows"> & {
  api: PageFormApi<F, D>;
  field: FieldOf<F>;
};

/** A text of the page, in the language being written. */
export function PageText<F extends PageForm, D extends SavedPage>({ api, field, ...props }: PageTextProps<F, D>) {
  const { model, form, locale, errors, fieldId, setText } = api;
  const path = `texts.${locale}.${field}`;
  return (
    <TextField
      {...props}
      id={fieldId(path)}
      spec={model.specs[field]}
      lang={locale}
      value={form.texts[locale][field]}
      error={errors[path]}
      errorOf={(entry) => errors[`${path}.${entry}`]}
      onChange={(value) => setText(locale, field, value)}
    />
  );
}
