import { adminHandler, TEAM } from "@/lib/auth/admin-handler";
import { CACHE_TAGS, refreshPublicSite } from "@/lib/cache";
import { json } from "@/lib/http";
import { withUploads } from "@/lib/storage";
import { createDestinationSchema, destinationService } from "@/modules/destinations";
import { readWithPhotos } from "@/modules/destinations/destination.form";

export const GET = adminHandler(TEAM, async () => json(await destinationService.list()));

export const POST = adminHandler(TEAM, async (req) => {
  const { fields, uploads } = await readWithPhotos(req);
  const input = createDestinationSchema.parse(fields);
  const destination = await withUploads(uploads, () => destinationService.create(input));
  refreshPublicSite(CACHE_TAGS.destinations);
  return json(destination, 201);
});
