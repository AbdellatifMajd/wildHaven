/**
 * The editor always ends with a line to write on. After a list, a table, a quote or a title it adds
 * one at the first click: it is there from the start, so that nothing moves under the text then.
 */
export const withLastLine = (html: string) => (!html || html.endsWith("</p>") ? html : `${html}<p></p>`);
