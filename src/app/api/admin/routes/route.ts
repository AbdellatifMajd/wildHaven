import { adminHandler, TEAM } from "@/lib/auth/admin-handler";
import { json, searchParams } from "@/lib/http";
import { limitKey } from "@/lib/rate-limit";
import { computeTrack } from "@/lib/routing";
import { trackQuerySchema } from "@/modules/places";

/** A path on foot between two places, computed when the dashboard asks for it. Off without ROUTING_PROVIDER. */
export const GET = adminHandler(TEAM, async (req, _ctx, user) => {
  const { from, to } = trackQuerySchema.parse(searchParams(req));
  limitKey(`tracks:${user.id}`, 20, 60_000);
  return json(await computeTrack(from, to, req.signal));
});
