"use client";

import type { PointerEvent, ReactNode } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ArrowLeft, ArrowRight, GripVertical, ImageUp, Star, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { imageSrc, type GalleryItem } from "@/types/images";
import { cn } from "@/utils/cn";
import { AppImage } from "./app-image";
import { ImageFileButton } from "./image-file-button";

type GalleryPhotoProps = {
  id: string;
  item: GalleryItem;
  index: number;
  isLast: boolean;
  /** Other photos are being prepared: this one cannot be replaced for the moment. */
  isWaiting: boolean;
  onMove: (to: number) => void;
  onReplace: (files: File[]) => void;
  onRemove: () => void;
  /** The fields under the photo. */
  children?: ReactNode;
};

/** Photos one under the other move up and down. */
const ARROW = "@max-[30.75rem]:rotate-90";

/** One photo of the gallery, with the ways to move it: dragged, with its arrows, or straight to the first place. */
export function GalleryPhoto({ id, item, index, isLast, isWaiting, onMove, onReplace, onRemove, children }: GalleryPhotoProps) {
  const { t } = useTranslation();
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: item.id });
  const position = index + 1;
  const named = (action: "remove" | "makeMain" | "earlier" | "later" | "replace") => {
    const label = t(`uploader.${action}`, { position });
    return { title: label, "aria-label": label };
  };

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn("relative flex flex-col rounded-md border bg-background", isDragging && "z-10 shadow-popover ring-2 ring-ring/40")}
    >
      <div
        // A mouse can take the photo itself; a finger on it scrolls the page.
        onPointerDown={(event: PointerEvent) => event.pointerType === "mouse" && listeners?.onPointerDown(event)}
        onDragStart={(event) => event.preventDefault()}
        className="relative aspect-3/2 cursor-grab overflow-hidden rounded-t-[5px] bg-muted active:cursor-grabbing"
      >
        <AppImage src={imageSrc(item)} alt={t("uploader.imageAlt", { position })} sizes="(width < 48rem) 100vw, 360px" />
        <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-1 p-1.5">
          <div className="flex flex-wrap gap-1">
            {index === 0 && <Badge variant="solid">{t("uploader.mainBadge")}</Badge>}
            {item.kind === "new" && <Badge>{t("uploader.newBadge")}</Badge>}
          </div>
          <Button type="button" variant="outline" size="icon-sm" id={`${id}.remove`} {...named("remove")} onClick={onRemove}>
            <X aria-hidden="true" />
          </Button>
        </div>
      </div>

      <div className="flex items-center p-1">
        <Button
          ref={setActivatorNodeRef}
          type="button"
          variant="ghost"
          size="icon-sm"
          {...attributes}
          {...listeners}
          aria-label={t("uploader.dragHandle", { position })}
          className="cursor-grab touch-none active:cursor-grabbing"
        >
          <GripVertical aria-hidden="true" />
        </Button>
        <Button type="button" variant="ghost" size="icon-sm" id={`${id}.earlier`} disabled={index === 0} {...named("earlier")} onClick={() => onMove(index - 1)}>
          <ArrowLeft className={ARROW} aria-hidden="true" />
        </Button>
        <Button type="button" variant="ghost" size="icon-sm" id={`${id}.later`} disabled={isLast} {...named("later")} onClick={() => onMove(index + 1)}>
          <ArrowRight className={ARROW} aria-hidden="true" />
        </Button>
        <span className="ml-auto flex">
          {index > 0 && (
            <Button type="button" variant="ghost" size="icon-sm" {...named("makeMain")} onClick={() => onMove(0)}>
              <Star aria-hidden="true" />
            </Button>
          )}
          <ImageFileButton variant="ghost" size="icon-sm" id={`${id}.replace`} isWaiting={isWaiting} {...named("replace")} onFiles={onReplace}>
            <ImageUp aria-hidden="true" />
          </ImageFileButton>
        </span>
      </div>
      {children && <div className="grid grid-cols-1 gap-3 px-2.5 pt-1 pb-3">{children}</div>}
    </li>
  );
}
