import { adminHandler, TEAM } from "@/lib/auth/admin-handler";
import { json, searchParams } from "@/lib/http";
import { limitKey } from "@/lib/rate-limit";
import { placeQuerySchema, placeService } from "@/modules/places";

/**
 * Places for the maps of the dashboard: the ones already known, suggestions while a name is
 * typed, or a wider search when it is asked for.
 */
export const GET = adminHandler(TEAM, async (req, _ctx, user) => {
  const query = placeQuerySchema.parse(searchParams(req));
  if (query.mode === "known") return json(await placeService.known());
  limitKey(`places:${user.id}`, 100, 60_000);
  if (query.mode === "suggest") return json(await placeService.suggest(query.q, { ...query, signal: req.signal }));
  return json(await placeService.search(query.q, req.signal));
});
