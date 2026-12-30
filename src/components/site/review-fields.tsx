"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { PHOTOS_MAX } from "@/modules/testimonials/testimonial.rules";
import { createPreview, PHOTO_FILES, preparePhoto, revokePreview } from "@/utils/images";
import type { ReviewFormWords } from "./i18n/review-form";
import { fill } from "./journey/fill";
import { Photo } from "./photo";

/** Pieces of the form of a review. */

const STAR = "M12 2.6l2.9 5.9 6.5.95-4.7 4.6 1.1 6.45L12 17.45 6.2 20.5l1.1-6.45-4.7-4.6 6.5-.95Z";

/** Five radio buttons drawn as stars: the arrows of the keyboard and the screen readers work by themselves. */
export function RatingField({
  id,
  value,
  onChange,
  error,
  words,
}: {
  id: string;
  value: number;
  onChange: (rating: number) => void;
  error?: string;
  words: ReviewFormWords;
}) {
  const [pointed, setPointed] = useState(0);
  const nameOf = (rating: number) => fill(words.ratingValue, { count: rating, word: words.ratings[rating - 1] });
  const shown = pointed || value;
  return (
    <fieldset
      className="field rate"
      role="radiogroup"
      aria-required="true"
      aria-invalid={error ? true : undefined}
      aria-describedby={error ? `${id}-error` : undefined}
    >
      <legend>{words.rating}</legend>
      <div className="rate-stars" onPointerLeave={() => setPointed(0)}>
        {words.ratings.map((_, index) => {
          const rating = index + 1;
          return (
            <label
              key={rating}
              className={rating <= shown ? "on" : undefined}
              onPointerEnter={({ pointerType }) => setPointed(pointerType === "mouse" ? rating : 0)}
            >
              <input
                id={rating === (value || 1) ? id : undefined}
                type="radio"
                name={id}
                value={rating}
                checked={rating === value}
                onChange={() => onChange(rating)}
              />
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d={STAR} />
              </svg>
              <span className="sr-only">{nameOf(rating)}</span>
            </label>
          );
        })}
      </div>
      {/* The radio buttons already say it to those who do not see it. */}
      <p className="rate-word" aria-hidden="true">
        {shown ? nameOf(shown) : words.ratingHint}
      </p>
      {error && (
        <p id={`${id}-error`} className="field-error">
          {error}
        </p>
      )}
    </fieldset>
  );
}

/** A photo of the traveller, ready to be sent, and its preview. */
export type PickedPhoto = { file: File; preview: string };

/** Up to three photos, made smaller one after the other: a phone has little memory. */
export function PhotoField({
  id,
  photos,
  onChange,
  isPreparing,
  onPreparing,
  words,
}: {
  id: string;
  photos: readonly PickedPhoto[];
  onChange: (update: (photos: readonly PickedPhoto[]) => readonly PickedPhoto[]) => void;
  isPreparing: boolean;
  onPreparing: (isPreparing: boolean) => void;
  words: ReviewFormWords;
}) {
  const input = useRef<HTMLInputElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const [problems, setProblems] = useState<readonly string[]>([]);
  const { photoProblems } = words;

  const choose = () => {
    if (isPreparing) return;
    if (photos.length >= PHOTOS_MAX) setProblems([photoProblems.tooMany]);
    else input.current?.click();
  };

  const add = async ({ target }: ChangeEvent<HTMLInputElement>) => {
    const files = [...(target.files ?? [])];
    // The same photo can be chosen again after it was removed.
    target.value = "";
    if (files.length === 0) return;

    const room = PHOTOS_MAX - photos.length;
    const found = files.length > room ? [photoProblems.tooMany] : [];
    setProblems([]);
    onPreparing(true);
    for (const file of files.slice(0, room)) {
      const ready = await preparePhoto(file);
      if (typeof ready === "string") found.unshift(fill(photoProblems[ready], { name: file.name }));
      else onChange((current) => [...current, { file: ready, preview: createPreview(ready) }]);
    }
    onPreparing(false);
    setProblems([...new Set(found)]);
  };

  const remove = (photo: PickedPhoto) => {
    onChange((current) => current.filter((item) => item !== photo));
    revokePreview(photo.preview);
    setProblems([]);
    button.current?.focus();
  };

  return (
    <div className="field" role="group" aria-labelledby={`${id}-label`}>
      <p id={`${id}-label`} className="field-label">
        {words.photos} <span>{words.optional}</span>
      </p>
      {photos.length > 0 && (
        <ul className="picked">
          {photos.map((photo, index) => (
            <li key={photo.preview} className="photo">
              <Photo src={photo.preview} alt={fill(words.photo, { number: index + 1 })} sizes="104px" />
              <button type="button" aria-label={fill(words.removePhoto, { number: index + 1 })} onClick={() => remove(photo)}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </li>
          ))}
        </ul>
      )}
      <button
        ref={button}
        type="button"
        className="pill pill-outline"
        aria-disabled={isPreparing || photos.length >= PHOTOS_MAX}
        aria-describedby={`${id}-hint`}
        onClick={choose}
      >
        {isPreparing ? words.preparing : words.addPhotos}
      </button>
      <input ref={input} type="file" accept={PHOTO_FILES} multiple hidden aria-hidden="true" onChange={(event) => void add(event)} />
      <p id={`${id}-hint`} className="hint">
        {words.photosHint}
      </p>
      {problems.length > 0 && (
        <div role="alert">
          {problems.map((problem) => (
            <p key={problem} className="field-error">
              {problem}
            </p>
          ))}
        </div>
      )}
      <p className="sr-only" role="status">
        {photos.length > 0 && !isPreparing && fill(words.photoCount, { count: photos.length })}
      </p>
    </div>
  );
}
