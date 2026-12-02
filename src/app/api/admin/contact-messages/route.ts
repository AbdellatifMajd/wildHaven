import { handler, json } from "@/lib/http";
import { contactMessageService } from "@/modules/contact-messages";

export const GET = handler(async () => json(await contactMessageService.list()));