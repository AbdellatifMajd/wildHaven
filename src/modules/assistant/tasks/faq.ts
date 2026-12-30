import type { Question } from "@/modules/shared/content.schema";
import { cleanLine, cleanParagraphs } from "../answer";
import type { AssistantRequest } from "../assistant.schema";
import { fold } from "../readable";
import { contextOf } from "./context";
import { fits, question, SPECS, type Plan } from "./plan";
import { faqInstructions } from "./prompts";

const MAX_TOKENS = 10_000;
const MAX_SUGGESTED = 6;

/** New questions of travellers, that the page already answers: one suggestion for each. */
export function faqPlan(request: AssistantRequest): Plan {
  const { kind, locale, texts, facts, refused } = request;
  const specs = SPECS[kind];
  const already = ((texts.faq ?? []) as Question[]).map((row) => row.question);
  const data = {
    texts: contextOf(specs, texts, (field) => field !== "faq"),
    facts,
    already,
    ...(refused && { refused }),
  };
  return {
    requests: [question(faqInstructions(request, refused !== undefined), data, MAX_TOKENS)],
    read([answer]) {
      const asked = new Set(already.map(fold));
      return (answer?.questions ?? [])
        .map((row) => ({ question: cleanLine(row.question), answer: cleanParagraphs(row.answer) }))
        .filter((row) => {
          const isNew = row.question && row.answer && fits(specs.faq, [row]) && !asked.has(fold(row.question));
          asked.add(fold(row.question));
          return isNew;
        })
        .slice(0, MAX_SUGGESTED)
        .map((row) => ({ field: "faq", locale, value: [row] }));
    },
  };
}
