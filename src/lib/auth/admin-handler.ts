import { AppError } from "@/lib/errors";
import { handler } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { readToken } from "./cookie";
import { verifyToken, type Role } from "./jwt";

export type SessionUser = { id: string; role: Role };

/** Roles of the dashboard (a USER account has none). */
export const TEAM = ["ADMIN", "EDITOR"] as const satisfies readonly Role[];
export const EVERY_ROLE = ["ADMIN", "EDITOR", "USER"] as const satisfies readonly Role[];

/**
 * The signed-in account, read from the database at each request: a deleted account, another
 * role or another password end the session at once, whatever the token says.
 */
async function sessionUser(req: Request): Promise<SessionUser | null> {
  const token = readToken(req);
  const payload = token ? await verifyToken(token) : null;
  if (!payload) return null;
  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: { id: true, role: true, sessionVersion: true },
  });
  return user?.sessionVersion === payload.version ? { id: user.id, role: user.role } : null;
}

/**
 * Handler of an /api/admin route. The roles come first, so a route cannot be written without
 * them. src/proxy.ts only filters: the documentation of Next.js asks not to rely on it alone.
 */
export const adminHandler = <C>(
  roles: readonly Role[],
  fn: (req: Request, ctx: C, user: SessionUser) => Promise<Response>,
) =>
  handler<C>(async (req, ctx) => {
    const user = await sessionUser(req);
    if (!user) throw new AppError(401, "UNAUTHORIZED", "Authentification requise");
    if (!roles.includes(user.role)) throw new AppError(403, "FORBIDDEN", "Accès refusé");
    return fn(req, ctx, user);
  });
