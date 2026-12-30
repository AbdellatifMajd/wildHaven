import Image from "next/image";
import { isShownAsIs } from "@/utils/personal-photos";

/** Width of the photo of a card (.cards). */
export const CARD_SIZES = "(min-width: 1240px) 395px, (min-width: 1000px) 31vw, (min-width: 620px) 46vw, 92vw";

/** On a list page, the main photo is the one of the first card that has any (`isFirst`: these cards are the first ones). */
export const mainCard = (cards: readonly { photo: unknown }[], isFirst: boolean) =>
  isFirst ? cards.findIndex(({ photo }) => photo) : -1;

type PhotoProps = {
  src: string;
  alt: string;
  position?: string;
  sizes: string;
  /** The main photo of the page, above the fold: loaded first. */
  isMain?: boolean;
};

/** Photo filling its positioned parent, cropped with `object-position`. */
export function Photo({ src, alt, position = "50% 50%", sizes, isMain = false }: PhotoProps) {
  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      preload={isMain}
      fetchPriority={isMain ? "high" : undefined}
      unoptimized={isShownAsIs(src)}
      style={{ objectFit: "cover", objectPosition: position }}
    />
  );
}
