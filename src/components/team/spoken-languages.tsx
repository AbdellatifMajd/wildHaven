"use client";

import { useTranslation } from "react-i18next";
import { FormField } from "@/components/shared/form-field";
import { languageName } from "@/components/site/team";
import { SPOKEN_LANGUAGES } from "@/modules/team/team.schema";
import { cn } from "@/utils/cn";

type SpokenLanguagesProps = {
  id: string;
  label: string;
  /** Codes, kept in the order of the list: the one in which the site names them. */
  value: readonly string[];
  onChange: (codes: string[]) => void;
};

/** The languages a person speaks, ticked in a list. */
export function SpokenLanguages({ id, label, value, onChange }: SpokenLanguagesProps) {
  const { i18n } = useTranslation();
  const locale = i18n.language.startsWith("en") ? "en" : "fr";
  const codes = [...new Set<string>([...SPOKEN_LANGUAGES, ...value])];
  const toggle = (code: string, isSpoken: boolean) => onChange(codes.filter((item) => (item === code ? isSpoken : value.includes(item))));

  return (
    <FormField id={id} label={label} labelFor={null}>
      <div id={id} role="group" tabIndex={-1} aria-labelledby={`${id}-label`} className="flex flex-wrap gap-2 outline-none">
        {codes.map((code) => {
          const isSpoken = value.includes(code);
          return (
            <label
              key={code}
              className={cn(
                "flex min-h-8 cursor-pointer items-center gap-2 rounded-md border px-2.5 text-13 transition-colors duration-150 hover:bg-muted has-focus-visible:border-ring has-focus-visible:ring-[3px] has-focus-visible:ring-ring/40 touch:min-h-11 touch:px-3",
                isSpoken && "border-foreground bg-muted font-medium",
              )}
            >
              <input
                type="checkbox"
                checked={isSpoken}
                onChange={(event) => toggle(code, event.target.checked)}
                className="size-4 shrink-0 cursor-pointer accent-foreground outline-none"
              />
              <span className="inline-block first-letter:uppercase">{languageName(code, locale)}</span>
            </label>
          );
        })}
      </div>
    </FormField>
  );
}
