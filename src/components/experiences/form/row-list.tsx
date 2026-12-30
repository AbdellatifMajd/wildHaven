"use client";

import { useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { ArrowDown, ArrowUp, Plus, Trash2, Undo2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { cn } from "@/utils/cn";

type RowListProps<T> = {
  /** Id of the group; the first control of a row must have the id `<id>.<n>`. */
  id: string;
  rows: readonly T[];
  onChange: (rows: T[]) => void;
  newRow: () => T;
  isBlank: (row: T) => boolean;
  max: number;
  /** "Rubrique 2" */
  nameOf: (number: number) => string;
  addLabel: string;
  /** Rows whose order means nothing have no arrows. */
  isOrdered?: boolean;
  rowClassName?: string;
  /** The controls of a row, next to its buttons. */
  children: (row: T, index: number, change: (changes: Partial<T>) => void) => ReactNode;
};

/** Rows to add, delete (and take back) and put in order. The focus follows what was done. */
export function RowList<T extends object>({ id, rows, onChange, newRow, isBlank, max, nameOf, addLabel, isOrdered, rowClassName, children }: RowListProps<T>) {
  const { t } = useTranslation("experiences");
  const [removed, setRemoved] = useState<{ index: number; row: T } | null>(null);
  const [news, setNews] = useState("");

  /** Shows the new rows, then moves to one of their controls: the button that was used may be gone. */
  const show = (next: T[], focusId: string) => {
    flushSync(() => onChange(next));
    document.getElementById(focusId)?.focus();
  };

  const remove = (index: number) => {
    const isLost = !isBlank(rows[index]);
    setRemoved(isLost ? { index, row: rows[index] } : null);
    show(rows.toSpliced(index, 1), isLost ? `${id}.undo` : `${id}.add`);
  };

  const undo = ({ index, row }: NonNullable<typeof removed>) => {
    setRemoved(null);
    show(rows.toSpliced(index, 0, row), `${id}.${index}`);
  };

  const move = (from: number, to: number) => {
    setNews(t("form.rows.moved", { name: nameOf(from + 1), number: to + 1 }));
    // The first row has no "up", the last one no "down".
    const isAtEnd = to === 0 || to === rows.length - 1;
    const direction = to < from === isAtEnd ? "down" : "up";
    show(rows.with(from, rows[to]).with(to, rows[from]), `${id}.${to}.${direction}`);
  };

  return (
    <div className="grid grid-cols-1 gap-3">
      {rows.map((row, index) => {
        const name = nameOf(index + 1);
        const change = (changes: Partial<T>) => onChange(rows.with(index, { ...row, ...changes }));
        return (
          <div key={index} role="group" aria-label={name} className={cn("flex flex-wrap items-start justify-end gap-1", rowClassName)}>
            <div className="min-w-0 grow basis-60">{children(row, index, change)}</div>
            {/* On a phone, the buttons go under the fields, together. */}
            <div className="flex gap-1">
              {isOrdered && rows.length > 1 && (
                <>
                  <RowButton id={`${id}.${index}.up`} label={t("form.rows.up", { name })} isDisabled={index === 0} onClick={() => move(index, index - 1)}>
                    <ArrowUp aria-hidden="true" />
                  </RowButton>
                  <RowButton id={`${id}.${index}.down`} label={t("form.rows.down", { name })} isDisabled={index === rows.length - 1} onClick={() => move(index, index + 1)}>
                    <ArrowDown aria-hidden="true" />
                  </RowButton>
                </>
              )}
              <RowButton label={t("form.rows.remove", { name })} onClick={() => remove(index)}>
                <Trash2 aria-hidden="true" />
              </RowButton>
            </div>
          </div>
        );
      })}

      {removed && (
        <div className="flex items-center justify-between gap-3 rounded-md bg-muted px-3 py-1.5">
          <p role="status" className="text-13">
            {t("form.rows.removed")}
          </p>
          <Button type="button" variant="outline" size="sm" id={`${id}.undo`} onClick={() => undo(removed)}>
            <Undo2 aria-hidden="true" />
            {t("form.rows.undo")}
          </Button>
        </div>
      )}

      {rows.length < max ? (
        <Button type="button" variant="outline" id={`${id}.add`} className="justify-self-start" onClick={() => show([...rows, newRow()], `${id}.${rows.length}`)}>
          <Plus aria-hidden="true" />
          {addLabel}
        </Button>
      ) : (
        <p className="text-xs text-muted-foreground">{t("form.rows.full", { max })}</p>
      )}
      <p role="status" className="sr-only">
        {news}
      </p>
    </div>
  );
}

type RowButtonProps = { id?: string; label: string; isDisabled?: boolean; onClick: () => void; children: ReactNode };

function RowButton({ id, label, isDisabled, onClick, children }: RowButtonProps) {
  return (
    <Button type="button" variant="ghost" size="icon" id={id} aria-label={label} disabled={isDisabled} onClick={onClick}>
      {children}
    </Button>
  );
}
