import sanitizeHtml from "sanitize-html";

/**
 * Keeps what the dashboard's editor can produce (src/components/shared/rich-text-editor.tsx)
 * and drops the rest: scripts, styles, frames, event attributes, javascript: links. The editor
 * is not a protection: a request can be made without it. Server only.
 */
export const cleanHtml = (html: string) =>
  sanitizeHtml(html, {
    allowedTags: [
      ...["p", "h2", "h3", "ul", "ol", "li", "strong", "em", "a", "blockquote", "br"],
      ...["table", "thead", "tbody", "tr", "th", "td"],
    ],
    allowedAttributes: { a: ["href"], th: ["scope"] },
    allowedSchemes: ["http", "https", "mailto", "tel"],
    allowProtocolRelative: false,
    transformTags: {
      th: (tagName, { scope }) => ({ tagName, attribs: { ...((scope === "col" || scope === "row") && { scope }) } }),
    },
  });
