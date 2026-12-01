import { handler, json } from "@/lib/http";
import { userService, createUserSchema } from "@/modules/users";

export const GET = handler(async () => json(await userService.list()));

export const POST = handler(async (req) => {
  const input = createUserSchema.parse(await req.json());
  return json(await userService.create(input), 201);
});

