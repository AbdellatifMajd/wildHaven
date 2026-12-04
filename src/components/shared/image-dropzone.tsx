"use client";

import { useRef, useState, type DragEvent } from "react";
import { UploadCloud } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useFormatters } from "@/hooks/use-formatters";
import { ACCEPTED_IMAGE_INPUT, MAX_IMAGE_BYTES } from "@/utils/images";
import { cn } from "@/utils/cn";

type ImageDropzoneProps = {
  id: string;
  multiple?: boolean;
  disabled?: boolean;
  describedBy?: string;
  onFiles: (files: File[]) => void;
};

/** Drag-and-drop area with a classic file picker as a keyboard-friendly fallback. */
export function ImageDropzone({ id, multiple = false, disabled, describedBy, onFiles }: ImageDropzoneProps) {
  const { t } = useTranslation();
  const format = useFormatters();
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    if (disabled) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
    setIsDragging(true);
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setIsDragging(false);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    if (disabled) return;
    const files = Array.from(event.dataTransfer.files);
    if (files.length > 0) onFiles(multiple ? files : files.slice(0, 1));
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={cn(
        "flex flex-col items-center justify-center gap-1.5 rounded-md border border-dashed border-border-strong bg-background px-4 py-6 text-center transition-colors duration-150",
        isDragging && "border-ring bg-muted",
        disabled && "opacity-60",
      )}
    >
      <UploadCloud className="size-5 text-muted-foreground" aria-hidden="true" />
      <p className="text-13">
        {t(multiple ? "uploader.dropMultiple" : "uploader.dropSingle")}{" "}
        <span className="text-muted-foreground">{t("uploader.or")}</span>{" "}
        <button
          type="button"
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
          aria-describedby={describedBy}
          className="rounded-sm font-medium underline underline-offset-4 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40 disabled:cursor-not-allowed"
        >
          {t("uploader.browse")}
        </button>
      </p>
      <p className="text-xs text-muted-foreground">
        {t("uploader.formats", { max: format.fileSize(MAX_IMAGE_BYTES) })}
      </p>
      <input
        ref={inputRef}
        id={id}
        type="file"
        accept={ACCEPTED_IMAGE_INPUT}
        multiple={multiple}
        disabled={disabled}
        tabIndex={-1}
        className="sr-only"
        onChange={(event) => {
          const files = Array.from(event.target.files ?? []);
          // Allow picking the same file again after removing it.
          event.target.value = "";
          if (files.length > 0) onFiles(files);
        }}
      />
    </div>
  );
}
