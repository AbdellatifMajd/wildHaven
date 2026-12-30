"use client";

import { useState, type ReactNode } from "react";
import { Copy } from "lucide-react";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { FormField } from "@/components/shared/form-field";
import { GrowingTextarea } from "@/components/shared/growing-textarea";
import { LOCALES, type Locale } from "@/components/site/i18n/config";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useErrorMessage } from "@/hooks/use-error-message";
import { tidyPhone } from "@/utils/phone";
import { fieldA11y } from "@/utils/validation";
import { answerLocale, hasWhatsapp, type Answer, type Person } from "./answer";
import { AnswerLinks } from "./answer-links";

type AnswerPanelProps = {
  /** Prefix of the element ids, unique on the page. */
  id: string;
  person: Person;
  /** The text ready in a language. `template` names it: what is typed in each one is kept. */
  write: (locale: Locale) => Answer;
  template?: string;
  /** Keeps a number that was completed here with its country code. */
  onPhone: (phone: string) => Promise<unknown>;
  /** Another choice, before the language. */
  children?: ReactNode;
  /** Said under the buttons, after "nothing is sent by itself". */
  hint?: string;
};

export const answerTextId = (id: string) => `${id}-text`;

/**
 * An answer in the language of the traveller, to read again and change here, then to send from
 * WhatsApp or from the mail software: the dashboard sends nothing by itself.
 */
export function AnswerPanel({ id, person, write, template = "", onPhone, children, hint }: AnswerPanelProps) {
  const { t } = useTranslation("bookings");
  const { t: tContent } = useTranslation("content");
  const errorMessage = useErrorMessage();
  const [locale, setLocale] = useState(answerLocale(person.locale));
  const [typed, setTyped] = useState<Record<string, string>>({});
  const [phone, setPhone] = useState(person.phone ?? "");
  // Asked until the window closes, even once completed: nothing moves under the pointer.
  const [isCodeAsked] = useState(!!phone && !hasWhatsapp(phone));

  const draft = `${template}/${locale}`;
  const ready = write(locale);
  const answer = { ...ready, text: typed[draft] ?? ready.text };

  const keepPhone = async () => {
    if (!hasWhatsapp(phone) || tidyPhone(phone) === person.phone) return;
    try {
      await onPhone(phone);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(answer.text);
      toast.success(t("answer.copied"));
    } catch {
      toast.error(t("answer.notCopied"));
    }
  };

  return (
    <section className="grid gap-3" aria-labelledby={`${id}-title`}>
      <h3 id={`${id}-title`} className="text-13 font-semibold">
        {t("answer.title", { name: person.name })}
      </h3>
      <div className="grid gap-3 sm:grid-cols-2">
        {children}
        <FormField id={`${id}-language`} label={t("answer.language")} hint={!person.locale && t("answer.unknownLanguage")}>
          <Select value={locale} onValueChange={(value) => setLocale(answerLocale(value))}>
            <SelectTrigger {...fieldA11y(`${id}-language`, { hint: !person.locale })}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {LOCALES.map((value) => (
                <SelectItem key={value} value={value}>
                  {tContent(`languages.${value}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FormField>
      </div>
      <FormField id={answerTextId(id)} label={t("answer.text")}>
        <GrowingTextarea
          id={answerTextId(id)}
          lang={locale}
          value={answer.text}
          onChange={({ target }) => setTyped((current) => ({ ...current, [draft]: target.value }))}
        />
      </FormField>
      {isCodeAsked && (
        <FormField id={`${id}-phone`} label={t("answer.phone")} hint={t(hasWhatsapp(phone) ? "answer.phoneComplete" : "answer.phoneHint")}>
          <Input
            {...fieldA11y(`${id}-phone`, { hint: true })}
            type="tel"
            value={phone}
            onChange={({ target }) => setPhone(target.value)}
            onBlur={() => void keepPhone()}
            className="sm:max-w-64"
          />
        </FormField>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <AnswerLinks person={{ ...person, phone }} answer={answer} size="full" />
        <Button type="button" variant="ghost" onClick={() => void copy()}>
          <Copy aria-hidden="true" />
          {t("answer.copy")}
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        {t("answer.byHand")} {hint}
      </p>
    </section>
  );
}
