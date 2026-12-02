import { handler, json } from "@/lib/http";
import { blogService } from "@/modules/blogs";

export const GET = handler(async () => json(await blogService.listPublished()));