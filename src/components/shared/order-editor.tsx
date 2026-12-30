"use client";

import { useEffect, useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
  type Modifier,
} from "@dnd-kit/core";
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ArrowDown, ArrowUp, GripVertical } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { cn } from "@/utils/cn";
import { AppImage } from "./app-image";

export type OrderRow = {
  id: string;
  name: string;
  photo: string | null | undefined;
  /** "Brouillon": its place counts once it is online. */
  note?: string;
};

/** Rows put in order among themselves: the treks, then the excursions. */
export type OrderGroup = { key: string; title?: string; rows: readonly OrderRow[] };

type OrderEditorProps = {
  groups: readonly OrderGroup[];
  /** The row at `from` goes to `to`, among the ids of its group. The new order is drawn at once (`useOrder`). */
  onMove: (ids: readonly string[], from: number, to: number) => void;
  onDone: () => void;
};

/** The order of a list on the site: short rows, dragged by their handle, moved by their arrows or by the keyboard. */
export function OrderEditor({ groups, onMove, onDone }: OrderEditorProps) {
  const { t } = useTranslation();
  const title = useRef<HTMLHeadingElement>(null);
  // The button that opened it is gone.
  useEffect(() => title.current?.focus(), []);

  return (
    <section className="grid grid-cols-1 gap-4">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <div className="min-w-0 flex-1 basis-64">
          <h2 ref={title} tabIndex={-1} className="text-15 font-semibold outline-none">
            {t("order.title")}
          </h2>
          <p className="mt-0.5 text-13 text-foreground-secondary">{t("order.hint")}</p>
        </div>
        <Button type="button" className="max-sm:w-full" onClick={onDone}>
          {t("order.done")}
        </Button>
      </div>
      {groups
        .filter(({ rows }) => rows.length > 0)
        .map((group) => (
          <Group key={group.key} group={group} onMove={onMove} />
        ))}
    </section>
  );
}

const onlyVertical: Modifier = ({ transform }) => ({ ...transform, x: 0 });

function Group({ group: { title, rows }, onMove }: { group: OrderGroup } & Pick<OrderEditorProps, "onMove">) {
  const { t } = useTranslation();
  const id = useId();
  const [news, setNews] = useState("");
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const ids = rows.map((row) => row.id);
  const told = (moved: string | number, to: string | number) => ({
    name: rows.find((row) => row.id === moved)?.name ?? "",
    position: ids.indexOf(String(to)) + 1,
    total: rows.length,
  });
  const announcements: Announcements = {
    onDragStart: ({ active }) => t("order.position", told(active.id, active.id)),
    onDragOver: ({ active, over }) => (over ? t("order.position", told(active.id, over.id)) : undefined),
    onDragEnd: ({ active, over }) => (over ? t("order.moved", told(active.id, over.id)) : undefined),
    onDragCancel: () => t("order.cancelled"),
  };

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    if (over && active.id !== over.id) onMove(ids, ids.indexOf(String(active.id)), ids.indexOf(String(over.id)));
  };

  const step = (from: number, to: number) => {
    setNews(t("order.moved", told(ids[from], ids[to])));
    flushSync(() => onMove(ids, from, to));
    // The first row has no "up", the last one no "down".
    const isAtEnd = to === 0 || to === rows.length - 1;
    document.getElementById(`${id}.${ids[from]}.${to < from === isAtEnd ? "down" : "up"}`)?.focus();
  };

  return (
    <div className="grid grid-cols-1 gap-2">
      {title && (
        <h3 id={`${id}-title`} className="text-13 font-semibold">
          {title}
        </h3>
      )}
      <DndContext
        id={id}
        sensors={sensors}
        collisionDetection={closestCenter}
        modifiers={[onlyVertical]}
        onDragEnd={handleDragEnd}
        accessibility={{ announcements, screenReaderInstructions: { draggable: t("order.keyboardHint") } }}
      >
        <SortableContext items={ids} strategy={verticalListSortingStrategy}>
          <ol aria-labelledby={title && `${id}-title`} className="divide-y rounded-md border">
            {rows.map((row, index) => (
              <Row
                key={row.id}
                row={row}
                id={`${id}.${row.id}`}
                position={index + 1}
                onUp={index > 0 ? () => step(index, index - 1) : undefined}
                onDown={index < rows.length - 1 ? () => step(index, index + 1) : undefined}
              />
            ))}
          </ol>
        </SortableContext>
      </DndContext>
      <p role="status" className="sr-only">
        {news}
      </p>
    </div>
  );
}

type RowProps = { row: OrderRow; id: string; position: number; onUp?: () => void; onDown?: () => void };

function Row({ row: { id: rowId, name, photo, note }, id, position, onUp, onDown }: RowProps) {
  const { t } = useTranslation();
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: rowId });

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        "flex items-center gap-2 bg-background px-2 py-1.5 first:rounded-t-md last:rounded-b-md sm:gap-3",
        isDragging && "relative z-10 rounded-md shadow-popover ring-2 ring-ring/40",
      )}
    >
      <Button
        ref={setActivatorNodeRef}
        type="button"
        variant="ghost"
        size="icon"
        {...attributes}
        {...listeners}
        aria-label={t("order.handle", { name })}
        className="cursor-grab touch-none active:cursor-grabbing"
      >
        <GripVertical aria-hidden="true" />
      </Button>
      <span className="w-5 shrink-0 text-center text-13 text-muted-foreground tabular-nums" aria-hidden="true">
        {position}
      </span>
      <div className="relative h-10 w-15 shrink-0 overflow-hidden rounded-sm bg-muted max-sm:hidden">
        <AppImage src={photo} alt="" sizes="60px" />
      </div>
      <p className="min-w-0 flex-1 py-1 text-sm break-words">
        <span className="font-medium">{name}</span>
        {note && <span className="text-13 text-muted-foreground"> · {note}</span>}
      </p>
      <div className="flex shrink-0">
        <Button type="button" variant="ghost" size="icon" id={`${id}.up`} aria-label={t("order.up", { name })} disabled={!onUp} onClick={onUp}>
          <ArrowUp aria-hidden="true" />
        </Button>
        <Button type="button" variant="ghost" size="icon" id={`${id}.down`} aria-label={t("order.down", { name })} disabled={!onDown} onClick={onDown}>
          <ArrowDown aria-hidden="true" />
        </Button>
      </div>
    </li>
  );
}
