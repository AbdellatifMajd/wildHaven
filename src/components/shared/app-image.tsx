import Image from "next/image";
import { ImageOff } from "lucide-react";
import { cn } from "@/utils/cn";

type AppImageProps = {
  src: string | null | undefined;
  alt: string;
  /** Text shown (and announced) when there is no image. */
  fallbackLabel?: string;
  sizes?: string;
  /** CSS object-position: the point kept visible when the image is cropped. */
  position?: string;
  className?: string;
};

/**
 * Image filling a `relative` parent. Uploads are written to public/uploads by
 * the backend at runtime, after the build, so they are served as-is
 * (`unoptimized`) instead of through the Image Optimization API. Local
 * `blob:` previews are never optimised either.
 */
export function AppImage({ src, alt, fallbackLabel, sizes = "320px", position, className }: AppImageProps) {
  if (!src) {
    return (
      <div
        className={cn(
          "absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-muted text-muted-foreground",
          className,
        )}
      >
        <ImageOff className="size-5" aria-hidden="true" />
        {fallbackLabel && <span className="text-xs">{fallbackLabel}</span>}
      </div>
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      fill
      unoptimized
      sizes={sizes}
      className={cn("object-cover", className)}
      style={{ objectPosition: position }}
    />
  );
}
