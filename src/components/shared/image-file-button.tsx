"use client";

import { useRef, type ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import { useMediaQuery } from "@/hooks/use-media-query";
import { PHOTO_FILES, PHOTO_FILES_ON_COMPUTER } from "@/utils/images";
import { cn } from "@/utils/cn";

type ImageFileButtonProps = Omit<ComponentProps<typeof Button>, "type" | "onClick" | "disabled"> & {
  multiple?: boolean;
  onFiles: (files: File[]) => void;
  /** Photos are being prepared. The button keeps the focus, for the next ones. */
  isWaiting?: boolean;
};

/** A button that opens the file dialog on the photos. */
export function ImageFileButton({ multiple, onFiles, isWaiting, className, ...props }: ImageFileButtonProps) {
  const input = useRef<HTMLInputElement>(null);
  const isComputer = useMediaQuery("(pointer: fine)");

  return (
    <>
      <Button
        type="button"
        variant="outline"
        aria-disabled={isWaiting || undefined}
        onClick={() => !isWaiting && input.current?.click()}
        className={cn("aria-disabled:cursor-default aria-disabled:opacity-50", className)}
        {...props}
      />
      <input
        ref={input}
        type="file"
        accept={isComputer ? PHOTO_FILES_ON_COMPUTER : PHOTO_FILES}
        multiple={multiple}
        hidden
        onChange={(event) => {
          const files = [...(event.target.files ?? [])];
          // Allows picking the same file again after removing it.
          event.target.value = "";
          if (files.length > 0) onFiles(files);
        }}
      />
    </>
  );
}
