import { adminHandler, TEAM } from "@/lib/auth/admin-handler";
import { CACHE_TAGS, refreshPublicSite } from "@/lib/cache";
import { json } from "@/lib/http";
import { withUploads } from "@/lib/storage";
import { readWithPhoto } from "@/modules/shared/photo-form";
import { createMemberSchema, teamService } from "@/modules/team";

/** Open to the editors too: a travel guide names who wrote it and who checked it. */
export const GET = adminHandler(TEAM, async () => json(await teamService.list()));

export const POST = adminHandler(["ADMIN"], async (req) => {
  const { fields, uploads } = await readWithPhoto(req, "photo", "team");
  const input = createMemberSchema.parse(fields);
  const member = await withUploads(uploads, () => teamService.create(input));
  refreshPublicSite(CACHE_TAGS.team);
  return json(member, 201);
});
