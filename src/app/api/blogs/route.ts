import { connection } from "next/server";
import { handler, json } from "@/lib/http";
import { blogService } from "@/modules/blogs";

export const GET = handler(async () => {
  // Read at each request: without it, the answer of the build would be kept.
  await connection();
  return json(await blogService.listForPublicApi());
});
