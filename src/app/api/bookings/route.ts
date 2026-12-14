import { handler, json } from "@/lib/http";
import { readPublicForm } from "@/lib/public-form";
import { bookingService, createBookingSchema } from "@/modules/bookings";

export const POST = handler(async (req) => {
  const input = createBookingSchema.parse(await readPublicForm(req, "booking"));
  const { reference, status } = await bookingService.request(input);
  return json({ reference, status }, 201);
});