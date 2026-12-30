import { z } from "zod";
import { ANSWER_FORMAT } from "../answer";
import { errorIds, hasId, NO_ANSWER, PHOTO_TYPE, tokenCount, type Adapter } from "./adapter";

const answerSchema = z.object({
  status: z.string().nullish(),
  steps: z
    .array(z.object({ type: z.string(), content: z.array(z.object({ type: z.string(), text: z.string().optional() })).catch([]) }))
    .catch([]),
  usage: z
    .object({ total_input_tokens: tokenCount, total_output_tokens: tokenCount, total_thought_tokens: tokenCount })
    .catch({ total_input_tokens: 0, total_output_tokens: 0, total_thought_tokens: 0 }),
});

const BLOCKED = ["safety", "recitation", "language", "prohibited_content", "spii", "blocklist", "content_blocked"];

/** Google Gemini, Interactions API. */
export const gemini: Adapter = {
  path: "/interactions",
  headers: (apiKey) => ({ "x-goog-api-key": apiKey, "api-revision": "2026-05-20" }),
  body: (model, { instructions, content, maxTokens }) => ({
    model,
    system_instruction: instructions,
    // Kept by the service for weeks otherwise.
    store: false,
    input: content.map((part) => (part.type === "text" ? part : { type: "image", mime_type: PHOTO_TYPE, data: part.base64 })),
    generation_config: { max_output_tokens: maxTokens },
    response_format: { type: "text", mime_type: "application/json", schema: ANSWER_FORMAT },
  }),
  read(answer) {
    const { data } = answerSchema.safeParse(answer);
    if (!data) return NO_ANSWER;
    const parts = data.steps.filter(({ type }) => type === "model_output").flatMap(({ content }) => content);
    const text = parts.map(({ type, text: part = "" }) => (type === "text" ? part : "")).join("");
    const { usage } = data;
    return {
      text: data.status === "completed" && text ? text : null,
      tokens: { input: usage.total_input_tokens, output: usage.total_output_tokens + usage.total_thought_tokens },
    };
  },
  explain(status, error) {
    if (status === 429 && hasId(error, "quota_exceeded")) return "credit";
    return errorIds(error).some((id) => BLOCKED.includes(id) || id.startsWith("image_")) ? "unusable" : undefined;
  },
};
