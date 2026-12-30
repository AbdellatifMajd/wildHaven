import { adminHandler } from "@/lib/auth/admin-handler";
import { json } from "@/lib/http";
import { userService, createUserSchema } from "@/modules/users";

export const GET = adminHandler(["ADMIN"], async () => {
  return json(await userService.list());
});

export const POST = adminHandler(["ADMIN"], async (req) => {
  const input = createUserSchema.parse(await req.json());
  return json(await userService.create(input), 201);
});

