"use client";

import { ImagePlus, Loader2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { PhotoProgress } from "@/hooks/use-image-files";
import { cn } from "@/utils/cn";
import { ImageFileButton } from "./image-file-button";

type ImageDropzoneProps = {
  /** Id of the button, named by the label `<id>-label` too. */
  id: string;
  multiple?: boolean;
  /** Files are above the picker, about to be dropped (`useFileDrop`). */
  isOver: boolean;
  progress: PhotoProgress | null;
  describedBy?: string;
  onFiles: (files: File[]) => void;
};

/** Where photos are added: a button, and the place where they can be dropped. */
export function ImageDropzone({ id, multiple = false, isOver, progress, describedBy, onFiles }: ImageDropzoneProps) {
  const { t } = useTranslation();
  const kind = multiple ? "Multiple" : "Single";

  return (
    <div
      className={cn(
        "grid justify-items-center gap-2 rounded-md border border-dashed border-border-strong bg-background px-4 py-5 text-center transition-colors duration-150",
        isOver && "border-ring bg-muted",
      )}
    >
      <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1">
        <ImageFileButton
          id={id}
          aria-labelledby={`${id}-label ${id}`}
          aria-describedby={describedBy}
          multiple={multiple}
          isWaiting={progress !== null}
          onFiles={onFiles}
        >
          <ImagePlus aria-hidden="true" />
          {t(`uploader.choose${kind}`)}
        </ImageFileButton>
        <span className="text-13 text-muted-foreground touch:hidden">{t(`uploader.drop${kind}`)}</span>
      </div>
      <div className="text-xs text-muted-foreground">
        <div role="status">
          {progress && (
            <p className="flex items-center gap-1.5">
              <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
              {t(`uploader.preparing${progress.total > 1 ? "Multiple" : "Single"}`)}
              {progress.total > 1 && (
                <span className="tabular-nums" aria-hidden="true">
                  {t("uploader.progress", progress)}
                </span>
              )}
            </p>
          )}
        </div>
        {!progress && <p>{t("uploader.formats")}</p>}
      </div>
    </div>
  );
}
