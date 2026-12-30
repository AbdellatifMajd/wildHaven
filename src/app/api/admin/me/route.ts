import { adminHandler, EVERY_ROLE, TEAM, type SessionUser } from "@/lib/auth/admin-handler";
import { setAuthCookie } from "@/lib/auth/cookie";
import { signToken } from "@/lib/auth/jwt";
import { json } from "@/lib/http";
import { limitKey } from "@/lib/rate-limit";
import { ownNameSchema, ownPasswordSchema, userService } from "@/modules/users";

/** Open to a USER account too, so that the dashboard can say that it has no access. */
export const GET = adminHandler(EVERY_ROLE, async (_req, _ctx, user) => json(await userService.findOrFail(user.id)));

/** Own name, or own password. */
export const PATCH = adminHandler(TEAM, async (req, _ctx, user) => {
  const body: unknown = await req.json();
  const isPassword = typeof body === "object" && body !== null && "newPassword" in body;
  if (isPassword) return changePassword(req, user, body);
  return json(await userService.update(user.id, ownNameSchema.parse(body)));
});

/** The other sessions of the account end, this one goes on. */
async function changePassword(req: Request, { id, role }: SessionUser, body: object) {
  limitKey(`password:${id}`, 5, 15 * 60_000);
  const { currentPassword, newPassword } = ownPasswordSchema.parse(body);
  const version = await userService.changeOwnPassword(id, currentPassword, newPassword);
  return setAuthCookie(req, json({ ok: true }), await signToken({ sub: id, role, version }));
}
