import { handler, json } from "@/lib/http";
import { clearAuthCookie } from "@/lib/auth/cookie";

export const POST = handler(async () => clearAuthCookie(json({ ok: true })));