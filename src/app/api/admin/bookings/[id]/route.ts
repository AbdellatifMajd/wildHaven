import { handler, json } from "@/lib/http";
import { bookingService, updateBookingSchema } from "@/modules/bookings";

type Ctx = { params: Promise<{ id: string }> };

export const GET = handler<Ctx>(async (_req, { params }) => {
  const { id } = await params;
  return json(await bookingService.findOrFail(id));
});

export const PATCH = handler<Ctx>(async (req, { params }) => {
  const { id } = await params;
  const input = updateBookingSchema.parse(await req.json());
  return json(await bookingService.update(id, input));
});

export const DELETE = handler<Ctx>(async (_req, { params }) => {
  const { id } = await params;
  await bookingService.delete(id);
  return json({ id });
});