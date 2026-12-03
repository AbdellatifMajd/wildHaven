"use client";

import { useState } from "react";
import { Info, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useFormatters } from "@/hooks/use-formatters";
import { imageName, imageSrc, type ImageValue } from "@/types/images";
import {
  checkImageFile,
  createPreview,
  MAX_IMAGE_BYTES,
  MAX_REQUEST_FILES_BYTES,
  revokePreview,
} from "@/utils/images";
import { AppImage } from "./app-image";
import { ImageDropzone } from "./image-dropzone";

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
  const [fileError, setFileError] = useState<string | null>(null);

  const replace = (next: ImageValue | null) => {
    if (value?.kind === "new") revokePreview(value.previewUrl);
    onChange(next);
  };

  const handleFiles = ([file]: File[]) => {
    const problem = checkImageFile(file);
    if (problem) {
      setFileError(
        t(`uploader.errors.${problem}`, { name: file.name, max: format.fileSize(MAX_IMAGE_BYTES) }),
      );
      return;
    }
    if (file.size + reservedBytes > MAX_REQUEST_FILES_BYTES) {
      setFileError(t("uploader.errors.total", { max: format.fileSize(MAX_REQUEST_FILES_BYTES) }));
      return;
    }
    setFileError(null);
    replace({ kind: "new", file, previewUrl: createPreview(file) });
  };

  return (
    <div className="grid gap-3">
      {value && (
        <figure className="grid gap-2">
          <div className="relative aspect-[1.91/1] w-full max-w-md overflow-hidden rounded-md border bg-muted">
            <AppImage src={imageSrc(value)} alt={alt} sizes="448px" />
            {!locked && (
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                onClick={() => replace(null)}
                aria-label={t("uploader.removeNamed", { name: imageName(value) })}
                className="absolute top-2 right-2 size-7 bg-card/90"
              >
                <X aria-hidden="true" />
              </Button>
            )}
          </div>
          <figcaption className="flex items-center gap-2 text-xs text-muted-foreground">
            <Badge tone={value.kind === "new" ? "info" : "outline"}>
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

      {!value && locked && emptyLabel && <p className="text-sm text-muted-foreground">{emptyLabel}</p>}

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
