import { z } from "zod";

/**
 * Path of a stored image: an upload (`/uploads/<folder>/…`) or one of the photos that
 * came with the static website (`/images/photos/…`, in public/).
 */
export const imagePath = (folder: string) =>
  z
    .string()
    .regex(
      new RegExp(`^/(uploads/${folder}|images/photos)/[a-zA-Z0-9_-]+\\.(jpg|jpeg|png|webp)$`, "i"),
      "Chemin d'image invalide",
    );
