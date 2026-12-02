import { handler, json } from "@/lib/http";
import { contactMessageService } from "@/modules/contact-messages";

type Ctx = { params: Promise<{ id: string }> };

export const GET = handler<Ctx>(async (_req, { params }) => {
  const { id } = await params;
  return json(await contactMessageService.findOrFail(id));
});

export const DELETE = handler<Ctx>(async (_req, { params }) => {
  const { id } = await params;
  await contactMessageService.delete(id);
  return json({ id });
});