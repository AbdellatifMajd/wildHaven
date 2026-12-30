"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { flushSync } from "react-dom";
import { ImageUp, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { useFileDrop } from "@/hooks/use-file-drop";
import { useImageFiles } from "@/hooks/use-image-files";
import { imageSrc, type ImageValue } from "@/types/images";
import { isShownAsIs } from "@/utils/personal-photos";
import { revokePreview } from "@/utils/images";
import { ImageDropzone } from "./image-dropzone";
import { ImageFileButton } from "./image-file-button";
import { PhotoErrors } from "./photo-errors";

type ImageUploaderProps = {
  id: string;
  value: ImageValue | null;
  onChange: (value: ImageValue | null) => void;
  alt: string;
  /** Bytes already used by other files sent in the same request. */
  reservedBytes?: number;
  describedBy?: string;
};

/** A single photo, whole: a cover, a portrait, the one for sharing. */
export function ImageUploader({ id, value, onChange, alt, reservedBytes = 0, describedBy }: ImageUploaderProps) {
  const { t } = useTranslation();
  const { prepare, progress } = useImageFiles();
  const [errors, setErrors] = useState<string[]>([]);
  const root = useRef<HTMLDivElement>(null);
  const isWaiting = progress !== null;

  /** The button that was used goes away with the photo, or with the place to add one: the next one takes the focus. */
  const change = (next: ImageValue | null) => {
    if (value?.kind === "new") revokePreview(value.previewUrl);
    const hadFocus = root.current?.contains(document.activeElement);
    flushSync(() => onChange(next));
    if (hadFocus) document.getElementById(id)?.focus();
  };

  const pick = async (files: File[]) => {
    const { images, errors: refusals } = await prepare(files.slice(0, 1), () => reservedBytes);
    setErrors(refusals);
    if (images.length > 0) change(images[0]);
  };

  const { isOver, dropProps } = useFileDrop((files) => void pick(files), isWaiting);

  return (
    <div ref={root} {...dropProps} className="grid grid-cols-1 gap-3">
      {value && (
        <figure className="grid justify-items-start gap-2">
          <Image src={imageSrc(value)} alt={alt} width={448} height={298} unoptimized={isShownAsIs(imageSrc(value))} className="h-auto max-h-72 w-auto max-w-full rounded-md border bg-muted" />
          <div className="flex flex-wrap items-center gap-2">
            <ImageFileButton
              id={id}
              aria-labelledby={`${id}-label ${id}`}
              aria-describedby={describedBy}
              size="sm"
              isWaiting={isWaiting}
              onFiles={(files) => void pick(files)}
            >
              <ImageUp aria-hidden="true" />
              {t("uploader.replaceSingle")}
            </ImageFileButton>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setErrors([]);
                change(null);
              }}
            >
              <X aria-hidden="true" />
              {t("uploader.removeSingle")}
            </Button>
            <p role="status" className="text-xs text-muted-foreground">
              {isWaiting ? t("uploader.preparingSingle") : value.kind === "new" && t("uploader.newSingle")}
            </p>
          </div>
        </figure>
      )}

      {!value && <ImageDropzone id={id} isOver={isOver} progress={progress} describedBy={describedBy} onFiles={(files) => void pick(files)} />}
      <PhotoErrors messages={errors} />
    </div>
  );
}
