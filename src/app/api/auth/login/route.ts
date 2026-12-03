import { handler, json } from "@/lib/http";
import { setAuthCookie } from "@/lib/auth/cookie";
import { authService, loginSchema } from "@/modules/auth";

export const POST = handler(async (req) => {
  const input = loginSchema.parse(await req.json());
  const { user, token } = await authService.login(input);
  return setAuthCookie(json({ user, token }), token);
});