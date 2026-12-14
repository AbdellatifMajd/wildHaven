import { handler, json } from "@/lib/http";
import { userService, createUserSchema } from "@/modules/users";
import { requireRole } from "@/lib/auth/current-user";

export const GET = handler(async (req) => {
  requireRole(req, "ADMIN");
  return json(await userService.list());
});

export const POST = handler(async (req) => {
  requireRole(req, "ADMIN");
  const input = createUserSchema.parse(await req.json());
  return json(await userService.create(input), 201);
});

