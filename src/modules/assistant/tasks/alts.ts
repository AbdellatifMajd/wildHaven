import { invalidField } from "@/lib/errors";
import { CONTENT_LOCALES } from "@/modules/shared/content.schema";
import { cleanLine, type Answer } from "../answer";
import type { AssistantRequest } from "../assistant.schema";
import { AssistantFailure } from "../failures";
import type { readPhoto, testPicture } from "./photos";
import type { Plan } from "./plan";
import { altsInstructions } from "./prompts";

export type Photos = { read: typeof readPhoto; test: typeof testPicture };

const PER_CALL = 4;
/** The limit of the forms, and what is comfortable to hear. */
const MAX_CHARACTERS = 191;
const ASKED_CHARACTERS = 125;
const MAX_TOKENS = 8000;

const nameOf = (index: number) => `photo${index + 1}`;
const named = (name: string, base64: string) => [{ type: "text", text: name } as const, { type: "photo", base64 } as const];
const textOf = ({ texts }: Answer, name: string) => cleanLine(texts.find(({ field }) => field === name)?.value ?? "");

/** What each photo shows, in every language. Nothing about the page is told: only what is seen can be written. */
export async function altsPlan({ kind, fields, refused }: AssistantRequest, photos: Photos): Promise<Plan> {
  const read = async (url: string) => {
    const base64 = await photos.read(kind, url);
    if (base64 === null) throw invalidField("fields", "Photo introuvable");
    return base64;
  };
  const calls = await Promise.all(
    Array.from({ length: Math.ceil(fields.length / PER_CALL) }, async (_, index) => {
      const urls = fields.slice(index * PER_CALL, (index + 1) * PER_CALL);
      return { urls, test: await photos.test(), pictures: await Promise.all(urls.map(read)) };
    }),
  );

  return {
    requests: calls.map(({ test, pictures }) => ({
      instructions: altsInstructions(CONTENT_LOCALES, pictures.map((_, index) => nameOf(index)), ASKED_CHARACTERS, refused !== undefined),
      content: [
        ...named("test", test.base64),
        ...pictures.flatMap((base64, index) => named(nameOf(index), base64)),
        ...(refused ? [{ type: "text", text: JSON.stringify({ refused }) } as const] : []),
      ],
      maxTokens: MAX_TOKENS,
    })),

    read(answers) {
      const seen = calls.flatMap(({ urls, test }, index) => {
        const answer = answers[index];
        const isSeen = answer && textOf(answer, "test").toLowerCase().match(/[a-z]+/g)?.join() === test.colours.join();
        return isSeen ? [{ urls, answer }] : [];
      });
      if (seen.length === 0) throw new AssistantFailure("blind");
      return seen.flatMap(({ urls, answer }) =>
        urls.flatMap((field, index) =>
          CONTENT_LOCALES.map((locale) => ({ field, locale, value: textOf(answer, `${nameOf(index)}.${locale}`) })).filter(
            ({ value }) => value !== "" && value.length <= MAX_CHARACTERS,
          ),
        ),
      );
    },
  };
}
