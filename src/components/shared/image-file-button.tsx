"use client";

import { useRef } from "react";
import { ImageUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ACCEPTED_IMAGE_INPUT } from "@/utils/images";

/** Small button that picks a file to replace an image. */
export function ImageFileButton({ label, onFile }: { label: string; onFile: (file: File) => void }) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <Button type="button" variant="outline" size="icon-sm" title={label} aria-label={label} onClick={() => input.current?.click()}>
        <ImageUp aria-hidden="true" />
      </Button>
      <input
        ref={input}
        type="file"
        accept={ACCEPTED_IMAGE_INPUT}
        tabIndex={-1}
        aria-hidden="true"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          // Allows picking the same file again.
          event.target.value = "";
          if (file) onFile(file);
        }}
      />
    </>
  );
}
