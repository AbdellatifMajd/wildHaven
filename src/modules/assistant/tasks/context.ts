import { isWritten, type TextSpecs, type TextValue } from "@/modules/shared/text-fields";
import { readable } from "../readable";

/** The written texts of the page as a reader sees them: what a suggestion may rely on. */
export const contextOf = (specs: TextSpecs, texts: Readonly<Record<string, TextValue>>, isUseful: (field: string) => boolean = () => true) =>
  Object.fromEntries(
    Object.entries(texts)
      .filter(([field, value]) => isWritten(value) && isUseful(field))
      .map(([field, value]) => [field, Array.isArray(value) ? value : readable(specs[field].kind, value)]),
  );
