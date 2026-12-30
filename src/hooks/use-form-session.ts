"use client";

import { useCallback, useMemo, useState } from "react";
import type { ContentLocale } from "@/modules/shared/content.schema";
import { changesOf, clashesWith, withChanges, type Change } from "./form-changes";
import { newReferences, nextReferences, textsToRead, withRead, type FormTexts, type References } from "./translation-references";
import { useWritingLocale } from "./use-writing-locale";

type Form = { texts: FormTexts };
type Stored = { updatedAt: string | null } | undefined;

/** What is stored, the form as it was opened on it, the form as it is now, and what its translations follow. */
type Session<S, F extends Form> = { saved: S; opened: F; form: F; references: References<F["texts"]> };

/** How what was typed is found in a form, then put on another one. */
export type TypingRules<F> = {
  changesOf: (opened: F, form: F) => Change[];
  withChanges: (form: F, changes: readonly Change[]) => F;
};
const PLAIN_RULES = { changesOf, withChanges };

/**
 * State of a form opened on something stored (`stored`: nothing for a new one). Pages stay mounted,
 * hidden, after a navigation: `restart` opens the form again on what a save has stored. What is
 * saved elsewhere meanwhile (another tab, another person) is taken in with what was typed here put
 * back on it, unless both changed the same thing. `toForm`, `isChanged` and `rules` belong to the
 * module, not to the render.
 */
export function useFormSession<S extends Stored, F extends Form>(
  stored: S,
  toForm: (saved: S) => F,
  isChanged: (opened: F, form: F, saved: S) => boolean,
  rules: TypingRules<F> = PLAIN_RULES,
) {
  const [locale] = useWritingLocale();
  const storedForm = useMemo(() => toForm(stored), [toForm, stored]);
  const [session, setSession] = useState<Session<S, F>>(() => ({
    saved: stored,
    opened: storedForm,
    form: storedForm,
    references: newReferences<F["texts"]>(storedForm.texts),
  }));
  const { saved, opened, form } = session;
  const isDirty = useMemo(() => form !== opened && isChanged(opened, form, saved), [isChanged, opened, form, saved]);
  /** What was changed since the form was opened. */
  const typed = useCallback(() => (isDirty ? rules.changesOf(opened, form) : []), [rules, isDirty, opened, form]);

  const open = (source: S, base: F, changes: readonly Change[] = []) => {
    const references = nextReferences<F["texts"]>(session.references, base.texts);
    setSession({ saved: source, opened: base, form: changes.length > 0 ? rules.withChanges(base, changes) : base, references });
    return references;
  };

  /** Starts again from a newer version, with what was typed here. Gives what was changed on both sides: what was typed here is shown. */
  const rebase = (newer: S) => {
    const base = newer === stored ? storedForm : toForm(newer);
    const changes = typed();
    open(newer, base, changes);
    return clashesWith(base, changes);
  };

  // A link or a place in a list changes what is stored, not always its date.
  const isNewer = stored !== saved && (stored?.updatedAt ?? "") >= (saved?.updatedAt ?? "");
  if (isNewer && clashesWith(storedForm, typed()).length === 0) rebase(stored);

  const update = (change: (form: F) => Partial<F>) => setSession((current) => ({ ...current, form: { ...current.form, ...change(current.form) } }));

  return {
    ...session,
    isDirty,
    typed,
    /** Whether these changes are all in the form already. */
    hasAll: (changes: readonly Change[]) => rules.changesOf(form, rules.withChanges(form, changes)).length === 0,
    putBack: (changes: readonly Change[]) => update((current) => rules.withChanges(current, changes)),
    /** The translation of a text was read again, and is still right. */
    markRead: (target: ContentLocale, field: string) =>
      setSession((current) => ({ ...current, references: withRead<F["texts"]>(current.references, current.form.texts, target, field) })),
    update,
    rebase,
    /** Opens the form again on `source`. Gives the texts whose translations are to be read again. */
    restart: (source: S) => {
      const base = toForm(source);
      return textsToRead(open(source, base), base.texts, locale);
    },
  };
}

/** What `useDraftCopy` needs of it. */
export type FormSession = {
  saved: Stored;
  typed: () => Change[];
  hasAll: (changes: readonly Change[]) => boolean;
  putBack: (changes: readonly Change[]) => void;
};
