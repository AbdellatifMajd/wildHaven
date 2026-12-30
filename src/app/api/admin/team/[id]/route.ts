import { adminHandler, TEAM } from "@/lib/auth/admin-handler";
import { CACHE_TAGS, refreshPublicSite } from "@/lib/cache";
import { json } from "@/lib/http";
import { withUploads } from "@/lib/storage";
import { readWithPhoto } from "@/modules/shared/photo-form";
import { teamService, updateMemberSchema } from "@/modules/team";

type Ctx = { params: Promise<{ id: string }> };

export const GET = adminHandler<Ctx>(TEAM, async (_req, { params }) => {
  const { id } = await params;
  return json(await teamService.findOrFail(id));
});

/** Only what changes. */
export const PATCH = adminHandler<Ctx>(["ADMIN"], async (req, { params }) => {
  const { id } = await params;
  const { fields, uploads } = await readWithPhoto(req, "photo", "team");
  const input = updateMemberSchema.parse(fields);
  const member = await withUploads(uploads, () => teamService.update(id, input));
  refreshPublicSite(CACHE_TAGS.team);
  return json(member);
});

export const DELETE = adminHandler<Ctx>(["ADMIN"], async (_req, { params }) => {
  const { id } = await params;
  await teamService.delete(id);
  refreshPublicSite(CACHE_TAGS.team);
  // The guides that named this person are read again, without the name.
  refreshPublicSite(CACHE_TAGS.guides);
  return json({ id });
});
