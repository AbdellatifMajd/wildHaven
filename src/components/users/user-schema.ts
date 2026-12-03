import { z } from "zod";
import { ROLES } from "@/types/entities";

/**
 * Mirrors `createUserSchema` (src/modules/users/user.schema.ts). That file
 * cannot be imported in the browser: it imports the Prisma runtime `Role` enum.
 */
export const userSchema = z.object({
  name: z.string().trim().min(2),
  email: z.email().trim().toLowerCase(),
  password: z.string().min(8),
  role: z.enum(ROLES).optional(),
});

export const userUpdateSchema = userSchema.partial();
