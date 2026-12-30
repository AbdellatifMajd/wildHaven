import { adminHandler, TEAM } from "@/lib/auth/admin-handler";
import { json } from "@/lib/http";
import { limitKey } from "@/lib/rate-limit";
import { assistantRequestSchema, assistantService } from "@/modules/assistant";

/** Whether the assistant is set up, and what it can still do today. */
export const GET = adminHandler(TEAM, async () => json(await assistantService.status()));

/** Suggestions for the texts of a form. Nothing is saved. */
export const POST = adminHandler(TEAM, async (req, _ctx, user) => {
  const request = assistantRequestSchema.parse(await req.json());
  limitKey(`assistant:${user.id}`, 10, 60_000);
  return json(await assistantService.suggest(request, req.signal));
});
