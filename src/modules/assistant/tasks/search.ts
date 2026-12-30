import { DESCRIPTION_MAX, TITLE_MAX, wholeSentences } from "@/components/site/seo-text";
import { cleanLine } from "../answer";
import type { AssistantRequest } from "../assistant.schema";
import { contextOf } from "./context";
import { question, SPECS, type Plan } from "./plan";
import { searchInstructions } from "./prompts";

/** A little less than the limits: a model does not count its characters well. */
const ASKED = { title: TITLE_MAX - 5, description: DESCRIPTION_MAX - 10 };
const MAX_TOKENS = 8000;

/** The website adds the name of the business by itself, when there is room. */
const BRAND_AT_AN_END = /^wild haven\s*[|:–—-]\s*|\s*[|:–—-]\s*wild haven$/i;
const LAST_PART = /\s*(?:[,|:–—]|\s-\s)[^,|:–—]*$/;

/** A title that is too long loses its last parts; one that has no part to lose is not a suggestion. */
function shortTitle(text: string): string {
  let title = cleanLine(text).replace(BRAND_AT_AN_END, "");
  while (title.length > TITLE_MAX && LAST_PART.test(title)) title = title.replace(LAST_PART, "");
  return title.length <= TITLE_MAX ? title : "";
}

const READERS: Readonly<Record<string, (text: string) => string>> = {
  metaTitle: shortTitle,
  metaDescription: (text) => wholeSentences(cleanLine(text)),
};

/** The title and the text of the page in the search results, within what a search engine shows. */
export function searchPlan(request: AssistantRequest): Plan {
  const { kind, locale, fields, texts, facts, refused } = request;
  const data = { texts: contextOf(SPECS[kind], texts), facts, ...(refused && { refused }) };
  return {
    requests: [question(searchInstructions(request, fields, ASKED, refused !== undefined), data, MAX_TOKENS)],
    read: ([answer]) =>
      fields.flatMap((field) => {
        const value = READERS[field](answer?.texts.find((text) => text.field === field)?.value ?? "");
        return value ? [{ field, locale, value }] : [];
      }),
  };
}
