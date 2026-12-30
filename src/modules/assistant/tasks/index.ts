import { invalidField } from "@/lib/errors";
import type { TextSpecs, TextValue } from "@/modules/shared/text-fields";
import type { AssistantRequest, AssistantTask } from "../assistant.schema";
import { altsPlan, type Photos } from "./alts";
import { faqPlan } from "./faq";
import { SPECS, type Plan } from "./plan";
import { rewritePlan, type SitePage } from "./rewrite";
import { searchPlan } from "./search";

export type Library = { photos: Photos; pages: (request: AssistantRequest) => Promise<SitePage[]> };

/** The only fields of these tasks; the other tasks write any text of the page. */
const FIELDS: Partial<Record<AssistantTask, readonly string[]>> = { search: ["metaTitle", "metaDescription"], faq: ["faq"] };

const isEntries = (value: TextValue, type: "string" | "object") => Array.isArray(value) && value.every((entry) => typeof entry === type);
const SHAPES = { days: "string", faq: "object" } as const;

/** Whether a text has the shape that its field has in the forms. */
function hasShape(specs: TextSpecs, field: string, value: TextValue) {
  const kind = Object.hasOwn(specs, field) ? specs[field].kind : null;
  if (kind === "days" || kind === "faq") return isEntries(value, SHAPES[kind]);
  return kind !== null && typeof value === "string";
}

/** What a request asks the model. A text or a field that the page does not have is a 422. */
export async function planOf(request: AssistantRequest, { photos, pages }: Library): Promise<Plan> {
  const { kind, task, fields, texts } = request;
  if (task === "alts") return altsPlan(request, photos);

  const specs = SPECS[kind];
  if (!Object.entries(texts).every(([field, value]) => hasShape(specs, field, value))) throw invalidField("texts", "Texte inconnu");
  const allowed = FIELDS[task] ?? Object.keys(specs);
  if (!fields.every((field) => allowed.includes(field))) throw invalidField("fields", "Champ inconnu");

  if (task === "search") return searchPlan(request);
  if (task === "faq") return faqPlan(request);
  // Only a text of the editor can hold links.
  const hasLinks = task === "improve" && fields.some((field) => specs[field].kind === "rich");
  const plan = rewritePlan({ ...request, task }, hasLinks ? await pages(request) : []);
  if (plan.requests.length === 0) throw invalidField("fields", "Rien à écrire");
  return plan;
}
