"use client";

import { useId, useState } from "react";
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
import {
  arrayMove,
  rectSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Info, Star, Undo2, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useFormatters } from "@/hooks/use-formatters";
import { useImageFiles } from "@/hooks/use-image-files";
import { imageName, imageSrc, newImageBytes, type GalleryItem } from "@/types/images";
import { MAX_REQUEST_FILES_BYTES, revokePreview } from "@/utils/images";
import { cn } from "@/utils/cn";
import { AppImage } from "./app-image";
import { ImageDropzone } from "./image-dropzone";
import { ImageFileButton } from "./image-file-button";

type ImageGalleryUploaderProps = {
  id: string;
  items: GalleryItem[];
  onChange: (items: GalleryItem[]) => void;
  /** Back to the saved images; absent when nothing changed. */
  onUndo?: () => void;
  notice?: string;
  /** Bytes used by other files of the same request (e.g. the Open Graph image). */
  reservedBytes?: number;
  describedBy?: string;
};

/**
 * Ordered gallery: add several files, drag & drop (pointer or keyboard) to reorder, and for
 * each image: replace, remove or make it the cover. Saved and new images are visually
 * distinguished; the order of `items` is the order sent to the backend.
 */
export function ImageGalleryUploader({
  id,
  items,
  onChange,
  onUndo,
  notice,
  reservedBytes = 0,
  describedBy,
}: ImageGalleryUploaderProps) {
  const { t } = useTranslation();
  const format = useFormatters();
  const readFiles = useImageFiles();
  const dndId = useId();
  const [fileErrors, setFileErrors] = useState<string[]>([]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const position = (itemId: string | number) => items.findIndex((item) => item.id === itemId) + 1;

  const announcements: Announcements = {
    onDragStart: ({ active }) => t("uploader.announcements.pickedUp", { position: position(active.id) }),
    onDragOver: ({ over }) =>
      over ? t("uploader.announcements.movedOver", { position: position(over.id) }) : undefined,
    onDragEnd: ({ over }) =>
      over ? t("uploader.announcements.dropped", { position: position(over.id) }) : undefined,
    onDragCancel: () => t("uploader.announcements.cancelled"),
  };

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    onChange(arrayMove(items, position(active.id) - 1, position(over.id) - 1));
  };

  const usedBytes = newImageBytes(items) + reservedBytes;

  const add = (files: File[]) => {
    const { images, errors } = readFiles(files, usedBytes);
    setFileErrors(errors);
    if (images.length > 0) onChange([...items, ...images.map((image) => ({ ...image, id: crypto.randomUUID() }))]);
  };

  const replace = (item: GalleryItem, file: File) => {
    const { images, errors } = readFiles([file], usedBytes - newImageBytes([item]));
    setFileErrors(errors);
    if (images.length === 0) return;
    if (item.kind === "new") revokePreview(item.previewUrl);
    onChange(items.map((current) => (current.id === item.id ? { ...images[0], id: crypto.randomUUID() } : current)));
  };

  const remove = (item: GalleryItem) => {
    if (item.kind === "new") revokePreview(item.previewUrl);
    onChange(items.filter((current) => current.id !== item.id));
  };

  const makeCover = (item: GalleryItem) => onChange([item, ...items.filter((current) => current.id !== item.id)]);

  return (
    <div className="grid gap-3">
      {onUndo && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="justify-self-start"
          onClick={() => {
            setFileErrors([]);
            onUndo();
          }}
        >
          <Undo2 aria-hidden="true" />
          {t("uploader.undo")}
        </Button>
      )}

      {items.length > 0 && (
        <>
          <p className="text-xs text-muted-foreground">{t("uploader.reorderHint")}</p>
          <DndContext
            id={dndId}
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
            accessibility={{
              announcements,
              screenReaderInstructions: { draggable: t("uploader.keyboardHint") },
            }}
          >
            <SortableContext items={items.map((item) => item.id)} strategy={rectSortingStrategy}>
              <ul className="grid grid-cols-[repeat(auto-fill,minmax(11rem,1fr))] gap-3">
                {items.map((item, index) => (
                  <SortableThumb
                    key={item.id}
                    item={item}
                    position={index + 1}
                    onMakeCover={() => makeCover(item)}
                    onReplace={(file) => replace(item, file)}
                    onRemove={() => remove(item)}
                  />
                ))}
              </ul>
            </SortableContext>
          </DndContext>
        </>
      )}

      <ImageDropzone id={id} multiple describedBy={describedBy} onFiles={add} />
      {usedBytes > 0 && (
        <p className="text-xs text-muted-foreground tabular-nums">
          {t("uploader.totalSize", {
            size: format.fileSize(usedBytes),
            max: format.fileSize(MAX_REQUEST_FILES_BYTES),
          })}
        </p>
      )}

      {notice && (
        <p className="flex items-start gap-2 text-xs text-muted-foreground">
          <Info className="mt-px size-3.5 shrink-0" aria-hidden="true" />
          {notice}
        </p>
      )}

      {fileErrors.length > 0 && (
        <ul className="grid gap-1 text-xs font-medium text-destructive" role="alert">
          {fileErrors.map((message) => (
            <li key={message}>{message}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

function SortableThumb({
  item,
  position,
  onMakeCover,
  onReplace,
  onRemove,
}: {
  item: GalleryItem;
  position: number;
  onMakeCover: () => void;
  onReplace: (file: File) => void;
  onRemove: () => void;
}) {
  const { t } = useTranslation();
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } =
    useSortable({ id: item.id });

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        "relative aspect-video overflow-hidden rounded-md border bg-muted",
        isDragging && "z-10 shadow-popover ring-2 ring-ring/40",
      )}
    >
      <AppImage src={imageSrc(item)} alt={t("uploader.imageAlt", { position })} sizes="240px" />
      <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-1 p-1.5">
        <div className="flex flex-wrap gap-1">
          {position === 1 && <Badge variant="solid">{t("uploader.mainBadge")}</Badge>}
          <Badge variant={item.kind === "new" ? "muted" : "outline"}>
            {t(item.kind === "new" ? "uploader.newBadge" : "uploader.savedBadge")}
          </Badge>
        </div>
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          onClick={onRemove}
          aria-label={t("uploader.removeNamed", { name: imageName(item) })}
          className="shrink-0"
        >
          <X aria-hidden="true" />
        </Button>
      </div>
      <button
        type="button"
        ref={setActivatorNodeRef}
        {...attributes}
        {...listeners}
        aria-label={t("uploader.dragHandle", { position })}
        className="absolute bottom-1.5 left-1.5 flex size-7 cursor-grab touch-none items-center justify-center rounded-md border bg-background text-muted-foreground outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/40 active:cursor-grabbing"
      >
        <GripVertical className="size-4" aria-hidden="true" />
      </button>
      <div className="absolute right-1.5 bottom-1.5 flex gap-1">
        {position > 1 && (
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            title={t("uploader.makeCover")}
            aria-label={`${t("uploader.makeCover")} (${imageName(item)})`}
            onClick={onMakeCover}
          >
            <Star aria-hidden="true" />
          </Button>
        )}
        <ImageFileButton label={t("uploader.replaceNamed", { name: imageName(item) })} onFile={onReplace} />
      </div>
    </li>
  );
}
