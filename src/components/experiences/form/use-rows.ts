"use client";

import { useState } from "react";

/**
 * Rows kept in one text. What is typed stays on the screen as it is typed (a row still empty, a
 * space at the end), while the text only holds what can be stored.
 *
 * `setRows` returns the new text, for the form.
 */
export function useRows<T>(text: string, read: (text: string) => T[], write: (rows: T[]) => string) {
  const [state, setState] = useState(() => ({ text, rows: read(text) }));
  // Changed from elsewhere: another language, a suggestion, a copy taken back.
  if (state.text !== text) setState({ text, rows: read(text) });

  const setRows = (rows: T[]) => {
    const next = write(rows);
    setState({ text: next, rows });
    return next;
  };
  return [state.rows, setRows] as const;
}
