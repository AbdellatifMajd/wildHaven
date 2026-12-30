import { z } from "zod";
import { ROLES } from "@/types/entities";

/** Shared with the forms of the dashboard. */

/** bcrypt only reads the first 72 bytes: a longer password would be cut without a word. */
const passwordSchema = z
  .string()
  .min(12, "12 caractères au minimum")
  .refine((value) => new TextEncoder().encode(value).length <= 72, "72 caractères au maximum");

const nameSchema = z.string().trim().min(2).max(191);

export const createUserSchema = z.object({
  name: nameSchema,
  email: z.email().max(191).trim().toLowerCase(),
  password: passwordSchema,
  role: z.enum(ROLES).optional(),
});

export const updateUserSchema = createUserSchema.partial();

/** What a person changes themselves (PATCH /api/admin/me): their name, or their password. */
export const ownNameSchema = z.object({ name: nameSchema });
export const ownPasswordSchema = z.object({ currentPassword: z.string().min(1).max(200), newPassword: passwordSchema });

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type OwnNameInput = z.infer<typeof ownNameSchema>;
export type OwnPasswordInput = z.infer<typeof ownPasswordSchema>;
