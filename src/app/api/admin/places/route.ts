import { z } from "zod";
import { handler, json, searchParams } from "@/lib/http";
import { requireRole } from "@/lib/auth/current-user";
import { searchPlaces } from "@/lib/geocoder";

const querySchema = z.object({ q: z.string().trim().min(2).max(120) });

/** Places found by name, for the map editor (ADMIN, like every change to an experience). */
export const GET = handler(async (req) => {
  requireRole(req, "ADMIN");
  const { q } = querySchema.parse(searchParams(req));
  return json(await searchPlaces(q));
});
