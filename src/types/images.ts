/** An image already stored by the backend, or a file picked in the browser. */
export type ImageValue =
  | { kind: "existing"; url: string }
  | { kind: "new"; file: File; previewUrl: string };

export type GalleryItem = ImageValue & { id: string };

/** Bytes of the files sent with the next request (saved images are not sent again). */
export const newImageBytes = (images: readonly (ImageValue | null)[]) =>
  images.reduce((total, image) => total + (image?.kind === "new" ? image.file.size : 0), 0);

export const imageSrc = (image: ImageValue) => (image.kind === "new" ? image.previewUrl : image.url);

export const imageName = (image: ImageValue) =>
  image.kind === "new" ? image.file.name : (image.url.split("/").pop() ?? image.url);
