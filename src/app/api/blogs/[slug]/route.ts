import { handler, json } from "@/lib/http";
import { blogService } from "@/modules/blogs";

type Ctx = { params: Promise<{ slug: string }> };

export const GET = handler<Ctx>(async (_req, { params }) => {
  const { slug } = await params;
  return json(await blogService.findPublishedBySlug(slug));
});