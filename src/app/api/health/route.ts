import { prisma } from "@/lib/prisma";

/** Health check of the container (Dockerfile): the app answers and reaches its database. */
export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return new Response("ok", { headers: { "Cache-Control": "no-store" } });
  } catch {
    return new Response("database unavailable", { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
