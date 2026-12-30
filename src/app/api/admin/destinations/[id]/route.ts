import { adminHandler, TEAM } from "@/lib/auth/admin-handler";
import { CACHE_TAGS, refreshPublicSite } from "@/lib/cache";
import { json } from "@/lib/http";
import { withUploads } from "@/lib/storage";
import { destinationService, updateDestinationSchema } from "@/modules/destinations";
import { readWithPhotos } from "@/modules/destinations/destination.form";

type Ctx = { params: Promise<{ id: string }> };

export const GET = adminHandler<Ctx>(TEAM, async (_req, { params }) => {
  const { id } = await params;
  return json(await destinationService.findOrFail(id));
});

/** Only what changes. */
export const PATCH = adminHandler<Ctx>(TEAM, async (req, { params }) => {
  const { id } = await params;
  const { fields, uploads } = await readWithPhotos(req);
  const input = updateDestinationSchema.parse(fields);
  const destination = await withUploads(uploads, () => destinationService.update(id, input));
  refreshPublicSite(CACHE_TAGS.destinations);
  return json(destination);
});

export const DELETE = adminHandler<Ctx>(TEAM, async (_req, { params }) => {
  const { id } = await params;
  await destinationService.delete(id);
  refreshPublicSite(CACHE_TAGS.destinations);
  // The travel guides of this destination are read again, without it.
  refreshPublicSite(CACHE_TAGS.guides);
  return json({ id });
});
