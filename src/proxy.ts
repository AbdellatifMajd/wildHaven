import { NextResponse, type NextRequest } from "next/server";
import { verifyToken } from "@/lib/auth/jwt";
import { AUTH_COOKIE } from "@/lib/auth/cookie";

function readToken(req: NextRequest) {
  const header = req.headers.get("authorization");
  if (header?.startsWith("Bearer ")) return header.slice(7);
  return req.cookies.get(AUTH_COOKIE)?.value;
}

const unauthorized = () =>
  NextResponse.json(
    { error: { code: "UNAUTHORIZED", message: "Authentification requise" } },
    { status: 401 },
  );

export async function proxy(req: NextRequest) {
  const token = readToken(req);
  const user = token ? await verifyToken(token) : null;
  if (!user) return unauthorized();

  const headers = new Headers(req.headers);
  headers.set("x-user-id", user.sub);
  headers.set("x-user-role", user.role);
  return NextResponse.next({ request: { headers } });
}

export const config = { matcher: "/api/admin/:path*" };