"use client";

import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import type { ImageValue } from "@/types/images";
import { checkImageFile, createPreview, MAX_IMAGE_BYTES, MAX_REQUEST_FILES_BYTES } from "@/utils/images";
import { useFormatters } from "./use-formatters";

type NewImage = Extract<ImageValue, { kind: "new" }>;

/**
 * Checks files picked in the browser with the backend's limits. Returns the accepted ones,
 * with a preview, and one translated message per refusal. `usedBytes`: the other new files
 * of the same request.
 */
export function useImageFiles() {
  const { t } = useTranslation();
  const format = useFormatters();

  return useCallback(
    (files: readonly File[], usedBytes: number) => {
      const images: NewImage[] = [];
      const errors = new Set<string>();
      let total = usedBytes;

      for (const file of files) {
        const problem = checkImageFile(file);
        if (problem) {
          errors.add(t(`uploader.errors.${problem}`, { name: file.name, max: format.fileSize(MAX_IMAGE_BYTES) }));
        } else if (total + file.size > MAX_REQUEST_FILES_BYTES) {
          errors.add(t("uploader.errors.total", { max: format.fileSize(MAX_REQUEST_FILES_BYTES) }));
        } else {
          total += file.size;
          images.push({ kind: "new", file, previewUrl: createPreview(file) });
        }
      }
      return { images, errors: [...errors] };
    },
    [t, format],
  );
}
