import { handler, json, searchParams } from "@/lib/http";
import { bookingService, adminCreateBookingSchema, bookingFiltersSchema } from "@/modules/bookings";

export const GET = handler(async (req) => {
  const filters = bookingFiltersSchema.parse(searchParams(req));
  return json(await bookingService.list(filters));
});

export const POST = handler(async (req) => {
  const input = adminCreateBookingSchema.parse(await req.json());
  return json(await bookingService.create(input), 201);
});