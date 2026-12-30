"use client";

import { useRef, type RefObject } from "react";
import Image from "next/image";
import { isShownAsIs } from "@/utils/personal-photos";
import { Photo } from "./photo";
import type { TripPhoto } from "./trip";

type ViewerLabels = {
  /** What the photos show, at the top of the open viewer. */
  title: string;
  close: string;
};
type GalleryLabels = ViewerLabels & {
  /** "See the 5 photos" */
  open: string;
};

type Dialog = RefObject<HTMLDialogElement | null>;

/** Photos under the main one; the last of them says how many there are when some are left out. */
const MORE = 4;
/** With fewer, the link to all of them stands in the same row. */
const WHOLE_ROW = 3;

/** What a visitor does to move by themselves. */
const MOVES = ["wheel", "touchmove", "pointerdown", "keydown", "close"];

/** Opens the viewer on a photo, and keeps it in place while the ones above it arrive with their real height. */
function openAt({ current: dialog }: Dialog, index: number) {
  if (!dialog) return;
  dialog.showModal();
  const show = () => dialog.querySelectorAll("li")[index]?.scrollIntoView({ behavior: "instant" });
  show();
  const arrivals = new AbortController();
  const { signal } = arrivals;
  dialog.addEventListener("load", show, { capture: true, signal });
  MOVES.forEach((move) => dialog.addEventListener(move, () => arrivals.abort(), { passive: true, signal }));
}

/** All the photos on the whole screen, one under the other. */
function Viewer({ viewer, photos, labels }: { viewer: Dialog; photos: readonly TripPhoto[]; labels: ViewerLabels }) {
  return (
    <dialog ref={viewer} className="viewer" aria-label={labels.title}>
      <div className="viewer-bar">
        <p>{labels.title}</p>
        <button type="button" className="pill pill-outline" onClick={() => viewer.current?.close()}>
          {labels.close}
        </button>
      </div>
      <ol>
        {photos.map(({ src, alt }) => (
          <li key={src}>
            {/* The size only reserves the space: the photo keeps its own proportions. */}
            <Image src={src} alt={alt} width={1920} height={1280} sizes="(min-width: 1000px) 960px, 100vw" unoptimized={isShownAsIs(src)} />
          </li>
        ))}
      </ol>
    </dialog>
  );
}

/** The main photo of a page and the next ones. Each one opens all of them. */
export function Gallery({ photos, labels }: { photos: readonly TripPhoto[]; labels: GalleryLabels }) {
  const viewer = useRef<HTMLDialogElement>(null);
  const [main, ...others] = photos;
  if (!main) return null;

  const mainPhoto = (
    <Photo src={main.src} alt={main.alt} position={main.position} sizes="(min-width: 1240px) 830px, (min-width: 1000px) 64vw, 100vw" isMain />
  );
  if (others.length === 0) {
    return (
      <div className="gallery">
        <div className="photo gallery-main">{mainPhoto}</div>
      </div>
    );
  }

  const shown = others.slice(0, MORE);
  return (
    <div className={shown.length < WHOLE_ROW ? "gallery gallery-few" : "gallery"}>
      <button type="button" className="photo gallery-main" onClick={() => openAt(viewer, 0)}>
        {mainPhoto}
      </button>
      <div className="gallery-more">
        {shown.map((photo, index) => (
          <button key={photo.src} type="button" className="photo" onClick={() => openAt(viewer, index + 1)}>
            <Photo src={photo.src} alt={photo.alt} position={photo.position} sizes="(min-width: 1000px) 200px, 25vw" />
            {index === MORE - 1 && others.length > MORE && (
              <span className="gallery-count" aria-hidden="true">
                +{others.length - MORE}
              </span>
            )}
          </button>
        ))}
      </div>
      <button type="button" className="more gallery-open" onClick={() => openAt(viewer, 0)}>
        {labels.open}
      </button>
      <Viewer viewer={viewer} photos={photos} labels={labels} />
    </div>
  );
}

/** Small photos, those of a review for example. Each one opens all of them. */
export function Thumbnails({ photos, labels }: { photos: readonly TripPhoto[]; labels: ViewerLabels }) {
  const viewer = useRef<HTMLDialogElement>(null);
  return (
    <div className="thumbnails" role="group" aria-label={labels.title}>
      {photos.map((photo, index) => (
        <button key={photo.src} type="button" className="photo" onClick={() => openAt(viewer, index)}>
          {/* Square: a wide photo is drawn larger than its frame. */}
          <Photo src={photo.src} alt={photo.alt} sizes="140px" />
        </button>
      ))}
      <Viewer viewer={viewer} photos={photos} labels={labels} />
    </div>
  );
}
