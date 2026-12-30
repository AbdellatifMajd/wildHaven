import { adminHandler, TEAM } from "@/lib/auth/admin-handler";
import { json } from "@/lib/http";
import { bookingService } from "@/modules/bookings";
import { contactMessageService } from "@/modules/contact-messages";
import { testimonialService } from "@/modules/testimonials";

/** How many requests, messages and reviews wait for somebody: read every minute by the menu of the dashboard. */
export const GET = adminHandler(TEAM, async () => {
  const [bookings, messages, reviews] = await Promise.all([
    bookingService.countWaiting(),
    contactMessageService.countWaiting(),
    testimonialService.countWaiting(),
  ]);
  return json({ bookings, messages, reviews });
});
