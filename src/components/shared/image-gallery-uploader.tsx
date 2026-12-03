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
import { GripVertical, Info, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useFormatters } from "@/hooks/use-formatters";
import { imageName, imageSrc, type GalleryItem } from "@/types/images";
import {
  checkImageFile,
  createPreview,
  MAX_IMAGE_BYTES,
  MAX_REQUEST_FILES_BYTES,
  revokePreview,
} from "@/utils/images";
import { cn } from "@/utils/cn";
import { AppImage } from "./app-image";
import { ImageDropzone } from "./image-dropzone";

type ImageGalleryUploaderProps = {
  id: string;
  items: GalleryItem[];
  onChange: (items: GalleryItem[]) => void;
  /** False in edit mode: the PATCH route cannot receive files. */
  allowAdd: boolean;
  notice?: string;
  /** Bytes used by other files of the same request (e.g. the Open Graph image). */
  reservedBytes?: number;
  describedBy?: string;
};

const newFilesBytes = (items: readonly GalleryItem[]) =>
  items.reduce((total, item) => total + (item.kind === "new" ? item.file.size : 0), 0);

/**
 * Ordered gallery: drag & drop (pointer or keyboard) to reorder, remove, add
 * new files. Saved and new images are visually distinguished; the order of
 * `items` is the order sent to the backend.
 */
export function ImageGalleryUploader({
  id,
  items,
  onChange,
  allowAdd,
  notice,
  reservedBytes = 0,
  describedBy,
}: ImageGalleryUploaderProps) {
  const { t } = useTranslation();
  const format = useFormatters();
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

  const handleFiles = (files: File[]) => {
    const errors: string[] = [];
    const added: GalleryItem[] = [];
    let usedBytes = newFilesBytes(items) + reservedBytes;
    let totalExceeded = false;

    for (const file of files) {
      const problem = checkImageFile(file);
      if (problem) {
        errors.push(
          t(`uploader.errors.${problem}`, { name: file.name, max: format.fileSize(MAX_IMAGE_BYTES) }),
        );
        continue;
      }
      if (usedBytes + file.size > MAX_REQUEST_FILES_BYTES) {
        totalExceeded = true;
        continue;
      }
      usedBytes += file.size;
      added.push({ id: crypto.randomUUID(), kind: "new", file, previewUrl: createPreview(file) });
    }

    if (totalExceeded) {
      errors.push(t("uploader.errors.total", { max: format.fileSize(MAX_REQUEST_FILES_BYTES) }));
    }
    setFileErrors(errors);
    if (added.length > 0) onChange([...items, ...added]);
  };

  const remove = (item: GalleryItem) => {
    if (item.kind === "new") revokePreview(item.previewUrl);
    onChange(items.filter((current) => current.id !== item.id));
  };

  const usedBytes = newFilesBytes(items) + reservedBytes;

  return (
    <div className="grid gap-3">
      {items.length > 0 ? (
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
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
                {items.map((item, index) => (
                  <SortableThumb
                    key={item.id}
                    item={item}
                    position={index + 1}
                    onRemove={() => remove(item)}
                  />
                ))}
              </ul>
            </SortableContext>
          </DndContext>
        </>
      ) : (
        !allowAdd && <p className="text-sm text-muted-foreground">{t("uploader.empty")}</p>
      )}

      {allowAdd && (
        <>
          <ImageDropzone id={id} multiple describedBy={describedBy} onFiles={handleFiles} />
          {usedBytes > 0 && (
            <p className="text-xs text-muted-foreground tabular-nums">
              {t("uploader.totalSize", {
                size: format.fileSize(usedBytes),
                max: format.fileSize(MAX_REQUEST_FILES_BYTES),
              })}
            </p>
          )}
        </>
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
  onRemove,
}: {
  item: GalleryItem;
  position: number;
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
        "relative aspect-[4/3] overflow-hidden rounded-md border bg-muted",
        isDragging && "z-10 shadow-lg ring-2 ring-zinc-400",
      )}
    >
      <AppImage src={imageSrc(item)} alt={t("uploader.imageAlt", { position })} sizes="240px" />
      <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-1 p-1.5">
        <div className="flex flex-wrap gap-1">
          {position === 1 && <Badge tone="solid">{t("uploader.mainBadge")}</Badge>}
          <Badge tone={item.kind === "new" ? "info" : "outline"}>
            {t(item.kind === "new" ? "uploader.newBadge" : "uploader.savedBadge")}
          </Badge>
        </div>
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          onClick={onRemove}
          aria-label={t("uploader.removeNamed", { name: imageName(item) })}
          className="size-7 shrink-0 bg-card/90"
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
        className="absolute bottom-1.5 left-1.5 flex size-7 cursor-grab touch-none items-center justify-center rounded-md border bg-card/90 text-muted-foreground hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none active:cursor-grabbing"
      >
        <GripVertical className="size-4" aria-hidden="true" />
      </button>
    </li>
  );
}
