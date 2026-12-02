import { handler, json } from "@/lib/http";
import { blogService, updateBlogSchema } from "@/modules/blogs";

type Ctx = { params: Promise<{ id: string }> };

export const GET = handler<Ctx>(async (_req, { params }) => {
  const { id } = await params;
  return json(await blogService.findOrFail(id));
});

export const PATCH = handler<Ctx>(async (req, { params }) => {
  const { id } = await params;
  const input = updateBlogSchema.parse(await req.json());
  return json(await blogService.update(id, input));
});

export const DELETE = handler<Ctx>(async (_req, { params }) => {
  const { id } = await params;
  await blogService.delete(id);
  return json({ id });
});