import type { NextResponse } from "next/server";
import { TOKEN_TTL } from "./jwt";

export const AUTH_COOKIE = "token";

/** The session token: the cookie of the browser, or the Bearer header of a script. */
export function readToken(req: Request) {
  const header = req.headers.get("authorization");
  if (header?.startsWith("Bearer ")) return header.slice(7);
  return new RegExp(`(?:^|;\\s*)${AUTH_COOKIE}=([^;]+)`).exec(req.headers.get("cookie") ?? "")?.[1];
}

/** A trial on this computer has no https, and Safari then refuses a "Secure" cookie: nobody could sign in. */
const isThisComputer = (req: Request) => /^(?:(?:[\w-]+\.)?localhost|127\.0\.0\.1)(?::\d+)?$/.test(req.headers.get("host") ?? "");

export function setAuthCookie(req: Request, res: NextResponse, token: string) {
  res.cookies.set(AUTH_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production" && !isThisComputer(req),
    sameSite: "lax",
    path: "/",
    maxAge: TOKEN_TTL,
  });
  return res;
}

export function clearAuthCookie(res: NextResponse) {
  res.cookies.delete(AUTH_COOKIE);
  return res;
}
