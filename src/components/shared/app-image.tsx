import Image from "next/image";
import { ImageOff } from "lucide-react";
import { cn } from "@/utils/cn";
import { isShownAsIs } from "@/utils/personal-photos";

type AppImageProps = {
  src: string | null | undefined;
  alt: string;
  sizes?: string;
  /** CSS object-position: the point kept visible when the image is cropped. */
  position?: string;
  className?: string;
};

/**
 * Image filling a `relative` parent, sent at the size it is shown.
 */
export function AppImage({ src, alt, sizes = "320px", position, className }: AppImageProps) {
  if (!src) {
    return (
      <div
        className={cn(
          "absolute inset-0 flex items-center justify-center bg-muted text-muted-foreground",
          className,
        )}
      >
        <ImageOff className="size-5" aria-hidden="true" />
      </div>
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      unoptimized={isShownAsIs(src)}
      className={cn("object-cover", className)}
      style={{ objectPosition: position }}
    />
  );
}
