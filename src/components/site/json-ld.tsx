/**
 * Structured data for search engines, as the Next.js JSON-LD guide recommends:
 * a plain <script> tag, with `<` escaped so no text from the database can close it.
 */
export function JsonLd({ data }: { data: object }) {
  return (
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />
  );
}
