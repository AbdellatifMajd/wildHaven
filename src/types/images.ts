/** An image already stored by the backend, or a file picked in the browser. */
export type ImageValue =
  | { kind: "existing"; url: string }
  | { kind: "new"; file: File; previewUrl: string };

export type GalleryItem = ImageValue & { id: string };

export const imageSrc = (image: ImageValue) => (image.kind === "new" ? image.previewUrl : image.url);

export const imageName = (image: ImageValue) =>
  image.kind === "new" ? image.file.name : (image.url.split("/").pop() ?? image.url);
