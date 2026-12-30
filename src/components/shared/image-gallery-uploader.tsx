"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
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
} from "@dnd-kit/core";
import { arrayMove, rectSortingStrategy, SortableContext, sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { Info, Undo2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { useFileDrop } from "@/hooks/use-file-drop";
import { useFormatters } from "@/hooks/use-formatters";
import { useImageFiles } from "@/hooks/use-image-files";
import { newImageBytes, type GalleryItem } from "@/types/images";
import { MAX_REQUEST_FILES_BYTES, revokePreview } from "@/utils/images";
import { GalleryPhoto } from "./gallery-photo";
import { ImageDropzone } from "./image-dropzone";
import { PhotoErrors } from "./photo-errors";

type ImageGalleryUploaderProps = {
  id: string;
  items: GalleryItem[];
  onChange: (items: GalleryItem[]) => void;
  /** Back to the saved images. Absent when nothing changed: a photo removed before a save cannot be taken back after it. */
  onUndo?: () => void;
  notice?: string;
  /** Bytes used by other files of the same request (e.g. the photo for sharing). */
  reservedBytes?: number;
  describedBy?: string;
  /** The fields drawn under each photo (its description), with their own labels. */
  renderField?: (item: GalleryItem, index: number) => ReactNode;
};

const withId = <T,>(image: T) => ({ ...image, id: crypto.randomUUID() });

/**
 * Photos in their order, the first one being the main one: add several files at once, move them
 * (mouse, finger, arrows, keyboard), replace, remove and take back. Large photos are made
 * smaller here, before they are sent.
 */
export function ImageGalleryUploader({ id, items, onChange, onUndo, notice, reservedBytes = 0, describedBy, renderField }: ImageGalleryUploaderProps) {
  const { t } = useTranslation();
  const format = useFormatters();
  const { prepare, progress } = useImageFiles();
  const dndId = useId();
  const [errors, setErrors] = useState<string[]>([]);
  const [removed, setRemoved] = useState<{ item: GalleryItem; index: number } | null>(null);
  const [news, setNews] = useState("");
  if (removed && !onUndo) setRemoved(null);
  /** The photos as they are once the new ones are prepared: some may have been moved or removed meanwhile. */
  const latest = useRef(items);
  useEffect(() => {
    latest.current = items;
  }, [items]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const indexOf = (itemId: string | number) => items.findIndex((item) => item.id === itemId);
  const positionOf = (itemId: string | number) => ({ position: indexOf(itemId) + 1 });
  const announcements: Announcements = {
    onDragStart: ({ active }) => t("uploader.announcements.pickedUp", positionOf(active.id)),
    onDragOver: ({ over }) => (over ? t("uploader.announcements.movedOver", positionOf(over.id)) : undefined),
    onDragEnd: ({ over }) => (over ? t("uploader.announcements.moved", positionOf(over.id)) : undefined),
    onDragCancel: () => t("uploader.announcements.cancelled"),
  };

  /** Shows the new order, then moves the focus: the button that was used may be gone. */
  const show = (next: GalleryItem[], focusId: string) => {
    flushSync(() => onChange(next));
    document.getElementById(focusId)?.focus();
  };

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    if (over && active.id !== over.id) onChange(arrayMove(items, indexOf(active.id), indexOf(over.id)));
  };

  const move = (item: GalleryItem, to: number) => {
    const from = indexOf(item.id);
    setNews(t("uploader.announcements.moved", { position: to + 1 }));
    // The first photo has no "earlier", the last one no "later".
    const isAtEnd = to === 0 || to === items.length - 1;
    const direction = to < from === isAtEnd ? "later" : "earlier";
    show(arrayMove(items, from, to), `${id}.${item.id}.${direction}`);
  };

  const add = async (files: File[]) => {
    const { images, errors: refusals } = await prepare(files, () => newImageBytes(latest.current) + reservedBytes);
    setErrors(refusals);
    if (images.length === 0) return;
    setNews(t("uploader.added", { count: images.length }));
    onChange([...latest.current, ...images.map(withId)]);
  };

  const replace = async (item: GalleryItem, files: File[]) => {
    const { images, errors: refusals } = await prepare(files.slice(0, 1), () => newImageBytes(latest.current.filter((other) => other.id !== item.id)) + reservedBytes);
    setErrors(refusals);
    if (images.length === 0) return;
    if (item.kind === "new") revokePreview(item.previewUrl);
    // Another photo, with another description: a new id. Its button takes the focus of the former one.
    const photo = withId(images[0]);
    const hadFocus = document.activeElement?.id === `${id}.${item.id}.replace`;
    flushSync(() => onChange(latest.current.map((current) => (current.id === item.id ? photo : current))));
    if (hadFocus) document.getElementById(`${id}.${photo.id}.replace`)?.focus();
  };

  const remove = (item: GalleryItem) => {
    if (removed?.item.kind === "new") revokePreview(removed.item.previewUrl);
    setErrors([]);
    setRemoved({ item, index: indexOf(item.id) });
    show(items.filter((current) => current.id !== item.id), `${id}.undo`);
  };

  const takeBack = ({ item, index }: NonNullable<typeof removed>) => {
    setRemoved(null);
    show(items.toSpliced(index, 0, item), `${id}.${item.id}.remove`);
  };

  const { isOver, dropProps } = useFileDrop((files) => void add(files), progress !== null);
  const newBytes = newImageBytes(items) + reservedBytes;

  return (
    <div {...dropProps} className="@container grid grid-cols-1 gap-3">
      {onUndo && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="justify-self-start"
          onClick={() => {
            setErrors([]);
            onUndo();
          }}
        >
          <Undo2 aria-hidden="true" />
          {t("uploader.undo")}
        </Button>
      )}

      {items.length > 1 && <p className="text-xs text-muted-foreground">{t("uploader.reorderHint")}</p>}
      {items.length > 0 && (
        <DndContext
          id={dndId}
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
          accessibility={{ announcements, screenReaderInstructions: { draggable: t("uploader.keyboardHint") } }}
        >
          <SortableContext items={items.map((item) => item.id)} strategy={rectSortingStrategy}>
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,15rem),1fr))] gap-3">
              {items.map((item, index) => (
                <GalleryPhoto
                  key={item.id}
                  id={`${id}.${item.id}`}
                  item={item}
                  index={index}
                  isLast={index === items.length - 1}
                  isWaiting={progress !== null}
                  onMove={(to) => move(item, to)}
                  onReplace={(files) => void replace(item, files)}
                  onRemove={() => remove(item)}
                >
                  {renderField?.(item, index)}
                </GalleryPhoto>
              ))}
            </ul>
          </SortableContext>
        </DndContext>
      )}

      {removed && (
        <div className="flex items-center justify-between gap-3 rounded-md bg-muted px-3 py-1.5">
          <p role="status" className="text-13">
            {t("uploader.removed")}
          </p>
          <Button type="button" variant="outline" size="sm" id={`${id}.undo`} onClick={() => takeBack(removed)}>
            <Undo2 aria-hidden="true" />
            {t("uploader.takeBack")}
          </Button>
        </div>
      )}

      <ImageDropzone id={id} multiple isOver={isOver} progress={progress} describedBy={describedBy} onFiles={(files) => void add(files)} />
      {newBytes > 0 && (
        <p className="text-xs text-muted-foreground tabular-nums">
          {t("uploader.totalSize", { size: format.fileSize(newBytes), max: format.fileSize(MAX_REQUEST_FILES_BYTES) })}
        </p>
      )}
      {notice && (
        <p className="flex items-start gap-2 text-xs text-muted-foreground">
          <Info className="mt-px size-3.5 shrink-0" aria-hidden="true" />
          {notice}
        </p>
      )}
      <PhotoErrors messages={errors} />
      <p role="status" className="sr-only">
        {news}
      </p>
    </div>
  );
}
