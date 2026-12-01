import { handler, json } from "@/lib/http";
import { experienceService } from "@/modules/experiences";

type Ctx = { params: Promise<{ slug: string }> };

export const GET = handler<Ctx>(async (_req, { params }) => {
  const { slug } = await params;
  return json(await experienceService.findPublishedBySlug(slug));
});