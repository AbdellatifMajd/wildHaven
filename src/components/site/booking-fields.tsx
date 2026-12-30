"use client";

import { useState, type ComponentProps, type KeyboardEvent, type ReactNode } from "react";

/** Pieces of the request form. */

type ControlProps = { id: string; "aria-invalid"?: true; "aria-describedby"?: string };

/** A field with its label, what helps to fill it in, and what is wrong with it. */
export function Field({
  id,
  label,
  optional,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  /** "(optional)", after the label. */
  optional?: string;
  hint?: string;
  error?: string;
  children: (props: ControlProps) => ReactNode;
}) {
  const described = [error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(" ");
  return (
    <div className="field">
      <label htmlFor={id}>
        {label}
        {optional && <span> {optional}</span>}
      </label>
      {children({ id, "aria-invalid": error ? true : undefined, "aria-describedby": described || undefined })}
      {error && (
        <p id={`${id}-error`} className="field-error">
          {error}
        </p>
      )}
      {hint && (
        <p id={`${id}-hint`} className="hint">
          {hint}
        </p>
      )}
    </div>
  );
}

/** A list of choices. The name chosen is written over the browser's own field, which cuts the long ones. */
export function Choice({ text, detail, ...select }: ComponentProps<"select"> & { text: string; detail?: string }) {
  return (
    <div className="choice">
      <span aria-hidden="true">
        {text}
        {detail && <small>{detail}</small>}
      </span>
      <select {...select} />
    </div>
  );
}

/** The most that the server accepts. */
const MAX_PEOPLE = 50;

/** Number of people, typed or changed with the two buttons. */
export function PeopleCounter({
  id,
  value,
  min,
  text,
  fewer,
  more,
  onChange,
  onKeyDown,
}: {
  id: string;
  value: number;
  min: number;
  /** "3 adults": said by screen readers when a button changes the number. */
  text: string;
  /** Names of the − and + buttons: "Fewer adults", "More adults". */
  fewer: string;
  more: string;
  onChange: (value: number) => void;
  onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => void;
}) {
  // What is being typed, kept as it is until the visitor leaves the field: "" on the way from 2 to 12.
  const [draft, setDraft] = useState<string | null>(null);
  const clamp = (count: number) => Math.min(MAX_PEOPLE, Math.max(min, count));
  const step = (by: number) => {
    setDraft(null);
    onChange(clamp(value + by));
  };

  return (
    <div className="stepper">
      <button type="button" aria-label={fewer} aria-disabled={value <= min} onClick={() => step(-1)}>
        −
      </button>
      <input
        id={id}
        type="number"
        min={min}
        max={MAX_PEOPLE}
        inputMode="numeric"
        enterKeyHint="next"
        autoComplete="off"
        value={draft ?? value}
        onFocus={(event) => event.target.select()}
        onChange={({ target }) => {
          setDraft(target.value);
          const typed = Number.parseInt(target.value, 10);
          if (!Number.isNaN(typed)) onChange(clamp(typed));
        }}
        onBlur={() => setDraft(null)}
        onKeyDown={onKeyDown}
        // The wheel of the mouse scrolls the page, it does not change the number.
        onWheel={(event) => event.currentTarget.blur()}
      />
      <button type="button" aria-label={more} aria-disabled={value >= MAX_PEOPLE} onClick={() => step(1)}>
        +
      </button>
      <span className="sr-only" role="status">
        {text}
      </span>
    </div>
  );
}
