import { z } from "zod";

export const createContactMessageSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.email().trim().toLowerCase(),
  phone: z.string().trim().min(6).max(20).optional(),
  message: z.string().trim().min(10).max(2000),
});

export type CreateContactMessageInput = z.infer<typeof createContactMessageSchema>;