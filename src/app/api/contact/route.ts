import { handler, json } from "@/lib/http";
import { contactMessageService, createContactMessageSchema } from "@/modules/contact-messages";

export const POST = handler(async (req) => {
  const input = createContactMessageSchema.parse(await req.json());
  const { id } = await contactMessageService.send(input);
  return json({ id }, 201);
});