import { handler, json } from "@/lib/http";
import { currentUser } from "@/lib/auth/current-user";
import { userService } from "@/modules/users";

export const GET = handler(async (req) => json(await userService.findOrFail(currentUser(req).id)));