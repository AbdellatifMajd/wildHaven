import { z } from "zod";
import { ANSWER_FORMAT } from "../answer";
import { asDataUrl, hasId, NO_ANSWER, tokenCount, type Adapter } from "./adapter";

const answerSchema = z.object({
  status: z.string().nullish(),
  output: z
    .array(z.object({ type: z.string(), content: z.array(z.object({ type: z.string(), text: z.string().optional() })).catch([]) }))
    .catch([]),
  usage: z.object({ input_tokens: tokenCount, output_tokens: tokenCount }).catch({ input_tokens: 0, output_tokens: 0 }),
});

const NO_CREDIT = [
  "insufficient_quota",
  "credit_balance_exhausted",
  "organization_spend_limit_exceeded",
  "project_spend_limit_exceeded",
  "api_key_spend_limit_exceeded",
  "organization_usage_limit_exceeded",
];

/** OpenAI, Responses API. */
export const openai: Adapter = {
  path: "/responses",
  headers: (apiKey) => ({ authorization: `Bearer ${apiKey}` }),
  body: (model, { instructions, content, maxTokens }) => ({
    model,
    instructions,
    max_output_tokens: maxTokens,
    // Kept by the service otherwise.
    store: false,
    input: [
      {
        role: "user",
        content: content.map((part) =>
          part.type === "text" ? { type: "input_text", text: part.text } : { type: "input_image", image_url: asDataUrl(part.base64) },
        ),
      },
    ],
    text: { format: { type: "json_schema", name: "suggestions", strict: true, schema: ANSWER_FORMAT } },
  }),
  read(answer) {
    const { data } = answerSchema.safeParse(answer);
    if (!data) return NO_ANSWER;
    const parts = data.output.filter(({ type }) => type === "message").flatMap(({ content }) => content);
    const isWhole = data.status === "completed" && !parts.some(({ type }) => type === "refusal");
    const text = parts.map(({ type, text = "" }) => (type === "output_text" ? text : "")).join("");
    return { text: isWhole && text ? text : null, tokens: { input: data.usage.input_tokens, output: data.usage.output_tokens } };
  },
  explain(status, error) {
    if (status === 429 && hasId(error, ...NO_CREDIT)) return "credit";
    return hasId(error, "invalid_prompt", "context_length_exceeded", "misalignment_policy_violation") ? "unusable" : undefined;
  },
};
