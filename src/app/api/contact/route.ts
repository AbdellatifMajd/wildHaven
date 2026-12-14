import { handler, json } from "@/lib/http";
import { readPublicForm } from "@/lib/public-form";
import { contactMessageService, createContactMessageSchema } from "@/modules/contact-messages";

export const POST = handler(async (req) => {
  const input = createContactMessageSchema.parse(await readPublicForm(req, "contact"));
  const { id } = await contactMessageService.send(input);
  return json({ id }, 201);
});