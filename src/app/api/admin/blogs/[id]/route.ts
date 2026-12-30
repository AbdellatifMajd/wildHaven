import { adminHandler, TEAM } from "@/lib/auth/admin-handler";
import { CACHE_TAGS, refreshPublicSite } from "@/lib/cache";
import { json } from "@/lib/http";
import { withUploads } from "@/lib/storage";
import { blogService, updateBlogSchema } from "@/modules/blogs";
import { readWithPhoto } from "@/modules/shared/photo-form";

type Ctx = { params: Promise<{ id: string }> };

export const GET = adminHandler<Ctx>(TEAM, async (_req, { params }) => {
  const { id } = await params;
  return json(await blogService.findOrFail(id));
});

/** Only what changes. */
export const PATCH = adminHandler<Ctx>(TEAM, async (req, { params }) => {
  const { id } = await params;
  const { fields, uploads } = await readWithPhoto(req, "coverImage", "blogs");
  const input = updateBlogSchema.parse(fields);
  const blog = await withUploads(uploads, () => blogService.update(id, input));
  refreshPublicSite(CACHE_TAGS.guides);
  return json(blog);
});

export const DELETE = adminHandler<Ctx>(TEAM, async (_req, { params }) => {
  const { id } = await params;
  await blogService.delete(id);
  refreshPublicSite(CACHE_TAGS.guides);
  return json({ id });
});
