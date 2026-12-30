import { adminHandler, TEAM } from "@/lib/auth/admin-handler";
import { json } from "@/lib/http";
import { contactMessageService } from "@/modules/contact-messages";

export const GET = adminHandler(TEAM, async () => json(await contactMessageService.list()));