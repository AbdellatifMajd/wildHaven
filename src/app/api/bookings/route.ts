import { handler, json } from "@/lib/http";
import { bookingService, createBookingSchema } from "@/modules/bookings";

export const POST = handler(async (req) => {
  const input = createBookingSchema.parse(await req.json());
  const { reference, status } = await bookingService.request(input);
  return json({ reference, status }, 201);
});