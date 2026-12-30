import { z } from "zod";
import { ANSWER_FORMAT } from "../answer";
import { hasId, NO_ANSWER, PHOTO_TYPE, tokenCount, type Adapter } from "./adapter";

const answerSchema = z.object({
  stop_reason: z.string().nullish(),
  content: z.array(z.object({ type: z.string(), text: z.string().optional() })).catch([]),
  usage: z.object({
    input_tokens: tokenCount,
    cache_creation_input_tokens: tokenCount,
    cache_read_input_tokens: tokenCount,
    output_tokens: tokenCount,
  }),
});

/** Anthropic, Messages API. */
export const anthropic: Adapter = {
  path: "/messages",
  headers: (apiKey) => ({ "x-api-key": apiKey, "anthropic-version": "2026-10-21" }),
  // No temperature: this version refuses it. No `thinking` nor `effort`: what they accept depends on the model.
  body: (model, { instructions, content, maxTokens }) => ({
    model,
    max_tokens: maxTokens,
    system: instructions,
    messages: [
      {
        role: "user",
        content: content.map((part) =>
          part.type === "text" ? part : { type: "image", source: { type: "base64", media_type: PHOTO_TYPE, data: part.base64 } },
        ),
      },
    ],
    output_config: { format: { type: "json_schema", schema: ANSWER_FORMAT } },
  }),
  read(answer) {
    const { data } = answerSchema.safeParse(answer);
    if (!data) return NO_ANSWER;
    const { usage } = data;
    const text = data.content.findLast(({ type }) => type === "text")?.text;
    return {
      text: data.stop_reason === "end_turn" && text ? text : null,
      tokens: {
        input: usage.input_tokens + usage.cache_creation_input_tokens + usage.cache_read_input_tokens,
        output: usage.output_tokens,
      },
    };
  },
  explain(status, error, headers) {
    if (status === 413) return "unusable";
    if (status !== 429 || hasId(error, "schema_compilation_rate_limit_exceeded")) return undefined;
    // A limit that ends says when; the monthly spending limit does not.
    return hasId(error, "enforced_spend_limit_reached") || !headers.has("retry-after") ? "credit" : undefined;
  },
};
