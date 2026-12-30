/** Lists saved as a CSV file, that a spreadsheet opens with a double click. */

/** What a spreadsheet would run as a formula. The visitors write these texts: an apostrophe makes them harmless. */
const FORMULA = /^[=+\-@\t\r]/;

const cell = (value: string | number) => {
  if (typeof value === "number") return String(value);
  const text = FORMULA.test(value) ? `'${value}` : value;
  return `"${text.replaceAll('"', '""')}"`;
};

/** Without this mark, Excel reads the accents wrong. */
const BOM = "\uFEFF";

/** `separator`: ";" where the comma is the decimal sign, as in French; "," elsewhere. */
export const toCsv = (rows: readonly (readonly (string | number)[])[], separator: ";" | ",") =>
  BOM + rows.map((row) => row.map(cell).join(separator)).join("\r\n");

export function downloadCsv(name: string, csv: string) {
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  // Safari reads the file after the click: released at once, there is nothing left to save.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
