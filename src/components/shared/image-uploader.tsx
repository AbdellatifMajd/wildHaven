"use client";

import { useState } from "react";
import { Info, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useFormatters } from "@/hooks/use-formatters";
import { useImageFiles } from "@/hooks/use-image-files";
import { imageName, imageSrc, type ImageValue } from "@/types/images";
import { revokePreview } from "@/utils/images";
import { AppImage } from "./app-image";
import { ImageDropzone } from "./image-dropzone";
import { ImageFileButton } from "./image-file-button";

type ImageUploaderProps = {
  id: string;
  value: ImageValue | null;
  onChange: (value: ImageValue | null) => void;
  alt: string;
  /** Edit mode: the current image is shown but cannot be changed. */
  locked?: boolean;
  lockedNotice?: string;
  emptyLabel?: string;
  /** Bytes already used by other files sent in the same request. */
  reservedBytes?: number;
  describedBy?: string;
};

/** Single optional image (cover, Open Graph). */
export function ImageUploader({
  id,
  value,
  onChange,
  alt,
  locked = false,
  lockedNotice,
  emptyLabel,
  reservedBytes = 0,
  describedBy,
}: ImageUploaderProps) {
  const { t } = useTranslation();
  const format = useFormatters();
  const readFiles = useImageFiles();
  const [fileError, setFileError] = useState<string | null>(null);

  const replace = (next: ImageValue | null) => {
    if (value?.kind === "new") revokePreview(value.previewUrl);
    onChange(next);
  };

  const handleFiles = (files: File[]) => {
    const { images, errors } = readFiles(files.slice(0, 1), reservedBytes);
    setFileError(errors[0] ?? null);
    if (images[0]) replace(images[0]);
  };

  return (
    <div className="grid gap-3">
      {value && (
        <figure className="grid gap-2">
          <div className="relative aspect-[1.91/1] w-full max-w-md overflow-hidden rounded-md border bg-muted">
            <AppImage src={imageSrc(value)} alt={alt} sizes="448px" />
            {!locked && (
              <div className="absolute top-2 right-2 flex gap-1">
                <ImageFileButton label={t("uploader.replaceNamed", { name: imageName(value) })} onFile={(file) => handleFiles([file])} />
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  onClick={() => replace(null)}
                  aria-label={t("uploader.removeNamed", { name: imageName(value) })}
                >
                  <X aria-hidden="true" />
                </Button>
              </div>
            )}
          </div>
          <figcaption className="flex items-center gap-2 text-xs text-muted-foreground">
            <Badge variant={value.kind === "new" ? "muted" : "outline"}>
              {t(value.kind === "new" ? "uploader.newBadge" : "uploader.savedBadge")}
            </Badge>
            <span className="truncate">{imageName(value)}</span>
            {value.kind === "new" && <span className="shrink-0">· {format.fileSize(value.file.size)}</span>}
          </figcaption>
        </figure>
      )}

      {!value && !locked && (
        <ImageDropzone id={id} describedBy={describedBy} onFiles={handleFiles} />
      )}

      {!value && locked && emptyLabel && <p className="text-13 text-muted-foreground">{emptyLabel}</p>}

      {locked && lockedNotice && (
        <p className="flex items-start gap-2 text-xs text-muted-foreground">
          <Info className="mt-px size-3.5 shrink-0" aria-hidden="true" />
          {lockedNotice}
        </p>
      )}

      {fileError && (
        <p className="text-xs font-medium text-destructive" role="alert">
          {fileError}
        </p>
      )}
    </div>
  );
}
