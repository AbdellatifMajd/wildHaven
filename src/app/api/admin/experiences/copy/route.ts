import { z } from "zod";
import { adminHandler } from "@/lib/auth/admin-handler";
import { json } from "@/lib/http";
import { copyExperience } from "@/modules/experiences/experience.copy";

const copySchema = z.object({ id: z.string().min(1).max(191) });

/** A draft: nothing changes on the public site. */
export const POST = adminHandler(["ADMIN"], async (req) => {
  const { id } = copySchema.parse(await req.json());
  return json(await copyExperience(id), 201);
});
