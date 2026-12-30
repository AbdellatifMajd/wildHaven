import { z } from "zod";
import { CONTENT_LOCALES } from "@/modules/shared/content.schema";
import { isPhone, tidyPhone } from "@/utils/phone";
import { EMAIL_MAX, isName } from "./booking.rules";

/** What the public forms ask a visitor (bookings and messages). */

export const nameSchema = z.string().trim().refine(isName, "Nom attendu, de 2 à 80 caractères");

export const emailSchema = z.string().trim().toLowerCase().pipe(z.email().max(EMAIL_MAX));

/** "" when the visitor gave none: the column of the bookings is never NULL. */
export const phoneSchema = z.union([
  z.literal(""),
  z.string().refine(isPhone, "Numéro de téléphone invalide").transform(tidyPhone),
]);

/** Language of the page, to answer in it. An unknown one is left out: no reason to refuse a request. */
export const visitorLocaleSchema = z.enum(CONTENT_LOCALES).optional().catch(undefined);
