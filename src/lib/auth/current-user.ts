import { AppError } from "@/lib/errors";
import type { Role } from "./jwt";

export type CurrentUser = { id: string; role: Role };

export function currentUser(req: Request): CurrentUser {
  const id = req.headers.get("x-user-id");
  const role = req.headers.get("x-user-role") as Role | null;
  if (!id || !role) throw new AppError(401, "UNAUTHORIZED", "Authentification requise");
  return { id, role };
}

export function requireRole(req: Request, ...roles: Role[]) {
  const user = currentUser(req);
  if (!roles.includes(user.role)) throw new AppError(403, "FORBIDDEN", "Accès refusé");
  return user;
}