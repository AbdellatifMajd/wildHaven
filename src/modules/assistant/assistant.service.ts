import { dayOf } from "@/modules/analytics/days";
import { cleanLine, readAnswer, type Answer } from "./answer";
import type { AssistantConfig } from "./assistant.config";
import type { AssistantRepository } from "./assistant.repository";
import type { AssistantRequest, AssistantResult, AssistantStatus, AssistantSuggestion } from "./assistant.schema";
import { findDoubts, findPhotoDoubts, readSource, type Written } from "./doubts";
import { AssistantFailure } from "./failures";
import type { ModelRequest } from "./providers/adapter";
import type { ask } from "./providers/ask";
import { fold, readable } from "./readable";
import { planOf, type Library } from "./tasks";
import { SPECS } from "./tasks/plan";

/** Calls made at the same time for one request. */
const TOGETHER = 4;
const MAX_MISSING = 8;
const MISSING_LENGTH = 200;

export class AssistantService {
  constructor(
    private readonly repository: AssistantRepository,
    private readonly photos: Library["photos"],
    /** Null: the assistant is not set up. Read at each request. */
    private readonly readConfig: () => AssistantConfig | null,
    private readonly askModel: typeof ask,
  ) {}

  async status(): Promise<AssistantStatus> {
    const config = this.readConfig();
    return { isAvailable: config !== null, remaining: config ? await this.remaining(config) : 0 };
  }

  /** Suggestions for the owner, who reads them before anything changes. `stopped`: nobody waits for them any more. */
  async suggest(request: AssistantRequest, stopped: AbortSignal): Promise<AssistantResult> {
    const config = this.readConfig();
    if (!config) throw new AssistantFailure("off");
    const plan = await planOf(request, { photos: this.photos, pages: ({ locale }) => this.repository.pages(locale) });
    await this.reserve(config, plan.requests.length);
    const answers = await this.askAll(config, request.task, plan.requests, stopped);
    const doubtsOf = doubtsFor(request);
    return {
      suggestions: plan.read(answers).map((draft) => ({ ...draft, doubts: doubtsOf(draft) })),
      missing: missingIn(answers),
      remaining: await this.remaining(config),
    };
  }

  private async remaining({ dailyLimit }: AssistantConfig) {
    return Math.max(0, dailyLimit - (await this.repository.callsOf(dayOf(new Date()))));
  }

  /** Before the calls: a call that fails is counted too, the service may charge it. */
  private async reserve(config: AssistantConfig, calls: number) {
    if (await this.repository.reserve(dayOf(new Date()), calls, config.dailyLimit)) return;
    throw new AssistantFailure((await this.remaining(config)) > 0 ? "tooMuch" : "limit");
  }

  /** One answer by request, null for the ones that failed: a long text keeps what could be written. When all fail, the reason is told. */
  private async askAll(config: AssistantConfig, task: string, requests: readonly ModelRequest[], stopped: AbortSignal) {
    const answers = new Array<Answer | null>(requests.length).fill(null);
    const failures: unknown[] = [];
    let next = 0;
    const work = async () => {
      while (next < requests.length && !stopped.aborted) {
        const index = next++;
        try {
          answers[index] = await this.askOnce(config, task, requests[index], stopped);
        } catch (error) {
          failures.push(error);
        }
      }
    };
    await Promise.all(Array.from({ length: TOGETHER }, work));
    if (stopped.aborted) throw new AssistantFailure("stopped");
    if (failures.length === requests.length) throw failures[0];
    return answers;
  }

  private async askOnce(config: AssistantConfig, task: string, request: ModelRequest, stopped: AbortSignal): Promise<Answer> {
    // A second call counts like the first one.
    const canAskAgain = () => this.repository.reserve(dayOf(new Date()), 1, config.dailyLimit);
    const { text, tokens } = await this.askModel(config, task, request, stopped, canAskAgain);
    // A count that is not written never costs the suggestion.
    await this.repository.addTokens(dayOf(new Date()), tokens).catch((error) => console.error("Tokens of the assistant not counted", error));
    const answer = text === null ? null : readAnswer(text);
    if (!answer) throw new AssistantFailure("unusable");
    return answer;
  }
}

type Draft = Omit<AssistantSuggestion, "doubts">;

/** What the owner has to check in a suggestion: what the page does not say, or what a photo cannot tell. */
function doubtsFor({ kind, task, from, texts, facts }: AssistantRequest): (draft: Draft) => string[] {
  if (task === "alts") return ({ locale, value }) => findPhotoDoubts({ text: readable("line", value), locale });
  const specs = SPECS[kind];
  const written: Written[] = [
    ...Object.entries(texts).map(([field, value]) => ({ text: readable(specs[field].kind, value), locale: from })),
    ...facts.map((text) => ({ text, locale: "en" as const })),
  ];
  const source = readSource(written, daysOf(texts, facts));
  return ({ field, locale, value }) => findDoubts({ text: readable(specs[field].kind, value), locale }, source);
}

/** Days of the trip: its programme, or what the form says ("Duration: 4 days"). */
function daysOf({ itinerary }: AssistantRequest["texts"], facts: readonly string[]) {
  const told = facts.map((fact) => Number(/^Duration: (\d+) days?$/.exec(fact)?.[1] ?? 0));
  return Math.max(Array.isArray(itinerary) ? itinerary.length : 0, ...told);
}

function missingIn(answers: readonly (Answer | null)[]) {
  const lines = answers.flatMap((answer) => answer?.missing ?? []).map((line) => cleanLine(line).slice(0, MISSING_LENGTH));
  return [...new Map(lines.filter(Boolean).map((line) => [fold(line), line])).values()].slice(0, MAX_MISSING);
}
