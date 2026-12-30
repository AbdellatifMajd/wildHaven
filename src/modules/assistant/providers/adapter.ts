import { z } from "zod";

/** What is asked to a model, whatever the service behind it. */
export type ModelRequest = {
  /** Fixed: nothing of what the owner typed. */
  instructions: string;
  content: readonly ({ type: "text"; text: string } | { type: "photo"; base64: string })[];
  /** The reasoning of the model counts in it. */
  maxTokens: number;
};

export type Tokens = { input: number; output: number };
/** `text`: null when the answer was refused or cut. */
export type ModelAnswer = { text: string | null; tokens: Tokens };

/** What a refusal of the service means, when its HTTP status alone does not say it. */
export type Refusal = "key" | "credit" | "settings" | "busy" | "unusable" | "blind";

export type Adapter = {
  path: string;
  headers: (apiKey: string) => Record<string, string>;
  body: (model: string, request: ModelRequest) => object;
  read: (answer: unknown) => ModelAnswer;
  /** `error` is the body of the answer, whatever it holds. */
  explain: (status: number, error: unknown, headers: Headers) => Refusal | undefined;
};

export const PHOTO_TYPE = "image/jpeg";
export const asDataUrl = (base64: string) => `data:${PHOTO_TYPE};base64,${base64}`;

export const tokenCount = z.number().nonnegative().catch(0);
export const NO_ANSWER: ModelAnswer = { text: null, tokens: { input: 0, output: 0 } };

/** Identifiers of an error, each service with its own names. Its message is for the developers and can quote the texts: never read. */
const errorSchema = z.object({
  type: z.string().optional().catch(undefined),
  code: z.union([z.string(), z.number()]).nullish().catch(undefined),
  details: z.object({ error_code: z.string().optional() }).optional().catch(undefined),
});
const errorBody = z.union([z.object({ error: errorSchema }).transform(({ error }) => error), errorSchema]);

export function errorIds(error: unknown): string[] {
  const { type, code, details } = errorBody.safeParse(error).data ?? {};
  return [type, code, details?.error_code].flatMap((id) => (id === undefined || id === null ? [] : [String(id)]));
}
export const hasId = (error: unknown, ...ids: string[]) => errorIds(error).some((id) => ids.includes(id));
