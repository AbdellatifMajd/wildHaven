import { Fragment } from "react";
import Image from "next/image";
import { toLines } from "@/utils/text";

/** Brand mark (moved from build.py). */
export function LogoMark({ big = false }: { big?: boolean }) {
  return (
    <svg className={big ? "logo-mark logo-big" : "logo-mark"} viewBox="0 0 48 48" aria-hidden="true">
      <path
        d="M7 45V22C7 12 15 9 19 7C22 5.5 23 4 24 2C25 4 26 5.5 29 7C33 9 41 12 41 22V45"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
      />
      <path d="M10 40L20 23L25 30L29 25L38 40Z" fill="currentColor" />
      <path d="M16.5 29L20 23L23.5 28L21 27L19.5 29L18 28Z" fill="#FAFAF8" />
      <circle cx="30" cy="17" r="3.2" fill="#B89A52" />
    </svg>
  );
}

type PhotoProps = {
  src: string;
  alt: string;
  position?: string;
  sizes: string;
  /** Above the fold: load at once and preload. */
  eager?: boolean;
  preload?: boolean;
  className?: string;
};

/** Photo filling its positioned parent, cropped with `object-position`. */
export function Photo({ src, alt, position = "50% 50%", sizes, eager, preload, className }: PhotoProps) {
  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      loading={eager ? "eager" : "lazy"}
      preload={preload}
      className={className}
      style={{ objectFit: "cover", objectPosition: position }}
    />
  );
}

/**
 * A text of the dictionaries: `*words*` become the italic Playfair accent (<em>)
 * and `\n` a line break. "Walk the High Atlas\nfrom *Ouirgane*"
 */
export function Rich({ text }: { text: string }) {
  return text.split("\n").map((line, i) => (
    <Fragment key={i}>
      {i > 0 && <br />}
      {line.split("*").map((part, j) => (j % 2 === 1 ? <em key={j}>{part}</em> : <Fragment key={j}>{part}</Fragment>))}
    </Fragment>
  ));
}

/** Difficulty meter: four triangles, `level` of them filled, then `labels[level]` ("Easy"). */
export function Meter({ level, labels }: { level: number; labels: readonly string[] }) {
  if (!level) return null;
  return (
    <span className="meter">
      <svg width="76" height="16" viewBox="0 0 76 16" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <path key={i} className={i < level ? "on" : "off"} d={`M${i * 19} 15L${i * 19 + 8} 2L${i * 19 + 16} 15Z`} />
        ))}
      </svg>
      {labels[level]}
    </span>
  );
}

/** "Starts Imlil": `label` is the dictionary's `starts`. */
export function Pin({ text, label }: { text: string; label: string }) {
  if (!text) return null;
  return (
    <p className="pin">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 22s7-6.5 7-12a7 7 0 1 0-14 0c0 5.5 7 12 7 12Z" />
        <circle cx="12" cy="10" r="2.5" />
      </svg>
      <span>
        <span className="pin-label">{label}</span> {text}
      </span>
    </p>
  );
}

/** Small arrow after a link label ("Details →"); moves right on hover. */
export function Arrow() {
  return (
    <svg className="arrow" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M2 8h11M9 4l4 4-4 4" />
    </svg>
  );
}

/** A text from the dashboard: a paragraph, or a list when it has several lines. */
export function Lines({ text }: { text: string }) {
  const lines = toLines(text);
  if (lines.length < 2) return <p>{text}</p>;
  return (
    <ul className="lines">
      {lines.map((line) => (
        <li key={line}>{line}</li>
      ))}
    </ul>
  );
}

export function Section({
  eyebrow,
  title,
  intro,
  className,
  children,
}: {
  eyebrow?: string;
  title: React.ReactNode;
  intro?: string;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <section className={className ? `section ${className}` : "section"}>
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <h2 className="title-center">{title}</h2>
      {intro && <p className="lede-center">{intro}</p>}
      {children}
    </section>
  );
}
