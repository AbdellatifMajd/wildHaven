import type { ReactNode } from "react";
import Link from "next/link";
import type { Locale } from "./i18n";
import { guideWords } from "./i18n/guides";
import { toSitePath, type RichElement, type RichNode } from "./rich-text";
import { SITE_URL } from "./seo";

/** A text written in the dashboard's editor, drawn from what `readRichText` found in it. */

function TextLink({ href, locale, children }: { href?: string; locale: Locale; children: ReactNode }) {
  if (!href) return children;
  const path = toSitePath(href, SITE_URL, locale);
  if (path) return <Link href={path}>{children}</Link>;
  return (
    <a href={href} rel="noopener">
      {children}
    </a>
  );
}

function Element({ element, locale }: { element: RichElement; locale: Locale }) {
  const { tag: Tag, id, scope } = element;
  const children = <Nodes nodes={element.children} locale={locale} />;
  if (Tag === "br") return <br />;
  if (Tag === "th") return <th scope={scope}>{children}</th>;
  if (Tag === "a") {
    return (
      <TextLink href={element.href} locale={locale}>
        {children}
      </TextLink>
    );
  }
  if (Tag === "table") {
    // Wider than a phone, it scrolls in its own frame: the keyboard has to reach it.
    return (
      <div className="table-scroll" role="group" aria-label={guideWords(locale).table} tabIndex={0}>
        <table>{children}</table>
      </div>
    );
  }
  return <Tag id={id}>{children}</Tag>;
}

const Nodes = ({ nodes, locale }: { nodes: readonly RichNode[]; locale: Locale }) =>
  nodes.map((node, index) => (typeof node === "string" ? node : <Element key={index} element={node} locale={locale} />));

/** `lang`: language of the text, when it is not the one of the page. */
export function Prose({ text, locale, lang }: { text: readonly RichNode[]; locale: Locale; lang?: string }) {
  return (
    <div className="prose" lang={lang}>
      <Nodes nodes={text} locale={locale} />
    </div>
  );
}
