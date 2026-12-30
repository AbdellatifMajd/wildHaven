"use client";

import { useState, useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";
import type { ImageValue } from "@/types/images";
import { createPreview, MAX_REQUEST_FILES_BYTES, preparePhoto, splitByRoom } from "@/utils/images";
import { useFormatters } from "./use-formatters";

type NewImage = Extract<ImageValue, { kind: "new" }>;
/** The photo being prepared, among how many. */
export type PhotoProgress = { number: number; total: number };

/** Pickers at work on the page. */
let running = 0;
const listeners = new Set<() => void>();

function count(change: 1 | -1) {
  running += change;
  for (const listener of listeners) listener();
}

/** Makes the forms of the page wait for a task, however it ends. */
async function whileFormsWait(task: () => Promise<void>) {
  count(1);
  try {
    await task();
  } finally {
    count(-1);
  }
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** Whether photos are being prepared, in any picker: a form saved now would go without them. */
export const useArePhotosInPreparation = () => useSyncExternalStore(subscribe, () => running > 0, () => false);

/** Prepares the photos picked in the browser, one at a time: a telephone could not hold several large ones. */
export function useImageFiles() {
  const { t } = useTranslation();
  const format = useFormatters();
  const [progress, setProgress] = useState<PhotoProgress | null>(null);

  /**
   * The photos that can be sent, with their preview, and one message per refusal. `usedBytes`:
   * the other new files of the same request, read once the photos are ready.
   */
  const prepare = async (files: readonly File[], usedBytes: () => number) => {
    const photos: { name: string; size: number; file: File }[] = [];
    const errors: string[] = [];
    await whileFormsWait(async () => {
      for (const [index, original] of files.entries()) {
        setProgress({ number: index + 1, total: files.length });
        const { name } = original;
        const file = await preparePhoto(original);
        if (typeof file === "string") errors.push(t(`uploader.errors.${file}`, { name }));
        else photos.push({ name, size: file.size, file });
      }
    }).finally(() => setProgress(null));

    const { fitting, left } = splitByRoom(photos, usedBytes());
    if (left.length > 0) {
      const names = left.map(({ name }) => name).join(", ");
      errors.push(t("uploader.errors.total", { count: left.length, names, max: format.fileSize(MAX_REQUEST_FILES_BYTES) }));
    }
    const images = fitting.map(({ file }): NewImage => ({ kind: "new", file, previewUrl: createPreview(file) }));
    return { images, errors };
  };

  return { prepare, progress };
}
