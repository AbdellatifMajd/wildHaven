import { z } from "zod";
import { ANSWER_FORMAT } from "../answer";
import { asDataUrl, hasId, NO_ANSWER, tokenCount, type Adapter } from "./adapter";

const textPart = z.object({ type: z.string(), text: z.string().optional() });
const answerSchema = z.object({
  choices: z
    .array(
      z.object({
        finish_reason: z.string().nullish(),
        // Models that reason answer in several parts.
        message: z.object({ content: z.union([z.string(), z.array(textPart)]).nullish(), refusal: z.string().nullish() }),
      }),
    )
    .catch([]),
  usage: z.object({ prompt_tokens: tokenCount, completion_tokens: tokenCount }).catch({ prompt_tokens: 0, completion_tokens: 0 }),
});

/** Chat Completions: Mistral, and the many servers that speak like it. */
export const chat: Adapter = {
  path: "/chat/completions",
  headers: (apiKey): Record<string, string> => (apiKey ? { authorization: `Bearer ${apiKey}` } : {}),
  // Nothing more than these fields: Mistral refuses the ones that it does not know.
  body: (model, { instructions, content, maxTokens }) => ({
    model,
    max_tokens: maxTokens,
    messages: [
      { role: "system", content: instructions },
      {
        role: "user",
        content: content.map((part) => (part.type === "text" ? part : { type: "image_url", image_url: { url: asDataUrl(part.base64) } })),
      },
    ],
    response_format: { type: "json_schema", json_schema: { name: "suggestions", strict: true, schema: ANSWER_FORMAT } },
  }),
  read(answer) {
    const { data } = answerSchema.safeParse(answer);
    if (!data) return NO_ANSWER;
    const [choice] = data.choices;
    const content = choice?.message.content ?? "";
    const text = typeof content === "string" ? content : content.map(({ type, text: part = "" }) => (type === "text" ? part : "")).join("");
    const isWhole = choice?.finish_reason === "stop" && !choice.message.refusal;
    return { text: isWhole && text ? text : null, tokens: { input: data.usage.prompt_tokens, output: data.usage.completion_tokens } };
  },
  explain(status, error, headers) {
    // An account of Mistral without a plan may send no request at all.
    if (status === 429 && headers.get("x-ratelimit-limit-req-minute") === "0") return "credit";
    if (status === 429 && hasId(error, "insufficient_quota")) return "credit";
    return hasId(error, "3059", "context_length_exceeded") ? "unusable" : undefined;
  },
};
