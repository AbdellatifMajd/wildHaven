import { handler, json } from "@/lib/http";
import { setAuthCookie } from "@/lib/auth/cookie";
import { limitKey, limitVisitor } from "@/lib/rate-limit";
import { authService, loginSchema } from "@/modules/auth";

export const POST = handler(async (req) => {
  limitVisitor(req, "login", 10, 15 * 60_000);
  const input = loginSchema.parse(await req.json());
  // Many addresses against one account. Loose on purpose: a few of them must not lock the owner out.
  limitKey(`login:${input.email}`, 1000, 60 * 60_000);
  const { user, token } = await authService.login(input);
  // The token stays in the HttpOnly cookie: no script of the page can read it.
  return setAuthCookie(req, json({ user }), token);
});
