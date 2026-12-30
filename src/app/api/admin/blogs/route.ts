import { adminHandler, TEAM } from "@/lib/auth/admin-handler";
import { CACHE_TAGS, refreshPublicSite } from "@/lib/cache";
import { json } from "@/lib/http";
import { withUploads } from "@/lib/storage";
import { blogService, createBlogSchema } from "@/modules/blogs";
import { readWithPhoto } from "@/modules/shared/photo-form";

export const GET = adminHandler(TEAM, async () => json(await blogService.list()));

export const POST = adminHandler(TEAM, async (req, _ctx, user) => {
  const { fields, uploads } = await readWithPhoto(req, "coverImage", "blogs");
  const input = createBlogSchema.parse(fields);
  const blog = await withUploads(uploads, () => blogService.create(input, user.id));
  refreshPublicSite(CACHE_TAGS.guides);
  return json(blog, 201);
});
