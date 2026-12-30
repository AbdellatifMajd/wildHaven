import { Fragment, type ReactNode } from "react";
import Link from "next/link";
import { toLines } from "@/utils/text";
import { getDictionary, localePath, type Locale } from "./i18n";
import { IN_ENGLISH } from "./i18n/untranslated";
import { Icon } from "./icon";
import { JsonLd } from "./json-ld";
import type { NamedPlace } from "./place";
import { breadcrumbSchema } from "./seo";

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

/** Difficulty: four summits, `level` of them filled, then the word. Nothing when it is not set. */
export function Meter({ level, labels }: { level: number; labels: readonly string[] }) {
  if (!level) return null;
  return (
    <span className="meter">
      <svg viewBox="0 0 76 16" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <path key={i} className={i < level ? "on" : "off"} d={`M${i * 19} 15L${i * 19 + 8} 2L${i * 19 + 16} 15Z`} />
        ))}
      </svg>
      {labels[level]}
    </span>
  );
}

/** A text from the dashboard: a paragraph, or a list when it has several lines. `lang`: when it is not the one of the page. */
export function Lines({ text, className = "", lang }: { text: string; className?: string; lang?: string }) {
  const lines = toLines(text);
  if (lines.length < 2 && !className) return <p lang={lang}>{text}</p>;
  return (
    <ul className={`lines ${className}`.trimEnd()} lang={lang}>
      {lines.map((line, index) => (
        <li key={index}>{line}</li>
      ))}
    </ul>
  );
}

/** A text of several paragraphs. */
export const Paragraphs = ({ text }: { text: string }) => toLines(text).map((line, index) => <p key={index}>{line}</p>);

/** "(en anglais)", after the name of a page that is not written in the visitor's language yet. */
export function EnglishMark({ page, locale }: { page: { languages: readonly Locale[] }; locale: Locale }) {
  if (page.languages.includes(locale)) return null;
  return (
    <span className="in-english" lang={locale}>
      {" "}
      {IN_ENGLISH[locale]}
    </span>
  );
}

/** Name of a destination, marked when it is still in English on a page in another language. */
export const PlaceName = ({ place: { name, english } }: { place: NamedPlace }) =>
  english?.includes("name") ? <span lang="en">{name}</span> : name;

/** `path`: in English. `lang`: language of the name, when it is not the one of the page. */
export type Crumb = { name: string; path: string; lang?: string };

/** Where the page stands in the site, for the visitors and for the search engines; the last one is the page itself. */
export function Crumbs({ items, locale }: { items: readonly Crumb[]; locale: Locale }) {
  const { nav } = getDictionary(locale);
  const trail: Crumb[] = [{ name: nav.home, path: "/" }, ...items].map((item) => ({ ...item, path: localePath(locale, item.path) }));
  return (
    <>
      <JsonLd data={breadcrumbSchema(trail)} />
      <nav className="crumbs" aria-label={nav.breadcrumb}>
        <ol>
          {trail.map(({ name, path, lang }, index) =>
            index < trail.length - 1 ? (
              <li key={path}>
                <Link href={path}>{name}</Link>
              </li>
            ) : (
              <li key={path} aria-current="page" lang={lang}>
                {name}
              </li>
            ),
          )}
        </ol>
      </nav>
    </>
  );
}

/** Top of a page: breadcrumb, title and a sentence. */
export function PageHead({
  crumbs,
  title,
  lead,
  locale,
  children,
}: {
  crumbs: readonly Crumb[];
  title: string;
  lead?: ReactNode;
  locale: Locale;
  children?: ReactNode;
}) {
  return (
    <header className="page-head">
      <Crumbs items={crumbs} locale={locale} />
      <h1 className="display">
        <Rich text={title} />
      </h1>
      {lead && <p className="lead">{lead}</p>}
      {children}
    </header>
  );
}

/** A band of the page with its title, and a text or a link next to it. */
export function Band({
  title,
  intro,
  tone,
  id,
  children,
}: {
  title: string;
  intro?: ReactNode;
  tone?: "paper" | "white";
  id?: string;
  children: ReactNode;
}) {
  return (
    <section className={tone ? `band band-${tone}` : "band"} id={id}>
      <div className="band-head">
        <h2>
          <Rich text={title} />
        </h2>
        {intro && <p>{intro}</p>}
      </div>
      {children}
    </section>
  );
}

/** "All treks →" */
export function More({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link className="more" href={href}>
      {children}
      <Icon name="arrow" />
    </Link>
  );
}

/** Questions of travellers and their answers. */
export function Faq({ items, lang }: { items: readonly { question: string; answer: string }[]; lang?: string }) {
  return (
    <div className="faq" lang={lang}>
      {items.map(({ question, answer }, index) => (
        <details key={index}>
          <summary>{question}</summary>
          <div>
            <Paragraphs text={answer} />
          </div>
        </details>
      ))}
    </div>
  );
}
