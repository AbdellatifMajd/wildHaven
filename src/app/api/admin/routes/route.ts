import { adminHandler, TEAM } from "@/lib/auth/admin-handler";
import { json, searchParams } from "@/lib/http";
import { limitKey } from "@/lib/rate-limit";
import { computeTrack } from "@/lib/routing";
import { trackQuerySchema } from "@/modules/places";

/** The way between two places of a trip that is being written. Off with ROUTING_PROVIDER=off. */
export const GET = adminHandler(TEAM, async (req, _ctx, user) => {
  const { from, to, mode } = trackQuerySchema.parse(searchParams(req));
  limitKey(`tracks:${user.id}`, 60, 60_000);
  return json(await computeTrack(from, to, mode, req.signal));
});
