"use client";

import { useState, type FormEvent } from "react";
import { Copy, Mail, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { answerLocale, hasWhatsapp, mailtoUrl } from "@/components/bookings/answer";
import { focusFirstError, FormField } from "@/components/shared/form-field";
import { GrowingTextarea } from "@/components/shared/growing-textarea";
import { LOCALES } from "@/components/site/i18n/config";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogForm,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useErrorMessage } from "@/hooks/use-error-message";
import { useFormatters } from "@/hooks/use-formatters";
import { useTripName } from "@/hooks/use-trip-name";
import { NAME_MAX } from "@/modules/bookings/booking.rules";
import { LINK_DAYS } from "@/modules/reviews/invite.schema";
import { useGetBookingsQuery } from "@/store/api/bookings-api";
import { useCreateReviewInviteMutation, useGetReviewInvitesQuery } from "@/store/api/review-invites-api";
import type { ReviewInviteDTO } from "@/types/entities";
import { whatsappUrl } from "@/utils/phone";
import { clearError, fieldA11y, type FieldErrors } from "@/utils/validation";
import { ExperienceSelect } from "./experience-select";
import { askableBookings, firstNameOf, linkMessage } from "./link-message";
import { personOf } from "./list-config";

type LinkDialogProps = {
  open: boolean;
  onClose: () => void;
  /** Already made: only the message is left. */
  link?: ReviewInviteDTO | null;
  /** Booking chosen before the window opens. */
  bookingId?: string | null;
};

/** Asks a traveller for a review: makes their personal link, then gives the message that brings it. */
export function LinkDialog({ open, onClose, ...start }: LinkDialogProps) {
  const { t: tc } = useTranslation();
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      {/* A click beside the window must not lose what is typed. */}
      <DialogContent
        className="sm:max-w-xl"
        closeLabel={tc("actions.close")}
        onInteractOutside={(event) => event.preventDefault()}
      >
        <Steps {...start} />
      </DialogContent>
    </Dialog>
  );
}

function Steps({ link = null, bookingId = null }: Pick<LinkDialogProps, "link" | "bookingId">) {
  const [made, setMade] = useState(link);
  return made ? <SendStep link={made} /> : <AskStep bookingId={bookingId} onMade={setMade} />;
}

/* ---------- who, and for which trip ---------- */

const FORM_ID = "review-link";
/** In the order of the screen: the first one to correct receives the focus. */
const FIELDS = ["booking", "experienceId", "recipient", "locale"] as const;
type Field = (typeof FIELDS)[number];
const fieldId = (field: Field) => `${FORM_ID}-${field}`;

/** A traveller who did not book here: the trip is chosen by hand. */
const WITHOUT = "without";

function AskStep({ bookingId, onMade }: { bookingId: string | null; onMade: (link: ReviewInviteDTO) => void }) {
  const { t } = useTranslation("testimonials");
  const { t: tc } = useTranslation();
  const { t: tContent } = useTranslation("content");
  const errorMessage = useErrorMessage();
  const format = useFormatters();
  const tripOf = useTripName();
  const { data: allBookings = [], isLoading: isReading } = useGetBookingsQuery();
  const { data: links = [] } = useGetReviewInvitesQuery();
  const [createLink, { isLoading }] = useCreateReviewInviteMutation();
  const [errors, setErrors] = useState<FieldErrors>({});
  /** Only what the team chose or typed: the booking gives the rest. */
  const [typed, setTyped] = useState<Partial<Record<Field, string>>>({});

  const bookings = askableBookings(allBookings, bookingId);
  const linked = new Set(links.map((link) => link.bookingId));
  const hasBookings = isReading || bookings.length > 0;
  const chosen = typed.booking ?? (hasBookings ? (bookings.find(({ id }) => id === bookingId)?.id ?? "") : WITHOUT);
  const booking = bookings.find(({ id }) => id === chosen);
  const experienceId = typed.experienceId ?? "";
  const recipient = typed.recipient ?? (booking ? firstNameOf(booking.fullName) : "");
  const locale = typed.locale ?? (booking ? answerLocale(booking.locale) : "");

  const setField = (field: Field, value: string) => {
    // Another booking is another person: their first name and their language come with it.
    setTyped((current) => (field === "booking" ? { booking: value } : { ...current, [field]: value }));
    setErrors((current) => (field === "booking" ? {} : clearError(current, field)));
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const language = LOCALES.find((value) => value === locale);
    const required = tc("validation.required");
    const found: FieldErrors = {
      ...(!chosen && { booking: required }),
      ...(chosen === WITHOUT && !experienceId && { experienceId: required }),
      ...(!recipient.trim() && { recipient: required }),
      ...(!language && { locale: required }),
    };
    setErrors(found);
    focusFirstError(FORM_ID, FIELDS, found);
    if (Object.keys(found).length > 0 || !language) return;
    try {
      const trip = booking ? { bookingId: booking.id } : { experienceId };
      onMade(await createLink({ ...trip, recipient: recipient.trim(), locale: language }).unwrap());
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const a11y = (field: Field, hint = false) => fieldA11y(fieldId(field), { error: errors[field], hint });

  return (
    <DialogForm noValidate onSubmit={(event) => void submit(event)}>
      <DialogHeader>
        <DialogTitle>{t("ask.title")}</DialogTitle>
        <DialogDescription>{t("ask.description", { days: LINK_DAYS })}</DialogDescription>
      </DialogHeader>
      <DialogBody className="grid content-start gap-4 sm:grid-cols-2">
        {hasBookings && (
          <FormField
            id={fieldId("booking")}
            label={t("ask.booking")}
            required
            hint={booking && linked.has(booking.id) ? t("ask.alreadyLinked") : t("ask.bookingHint")}
            error={errors.booking}
            className="sm:col-span-2"
          >
            <Select value={chosen} onValueChange={(value) => setField("booking", value)}>
              <SelectTrigger {...a11y("booking", true)}>
                <SelectValue placeholder={t(isReading ? "ask.loading" : "ask.chooseBooking")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={WITHOUT}>{t("ask.withoutBooking")}</SelectItem>
                {bookings.map(({ id, fullName, date }) => (
                  <SelectItem key={id} value={id}>
                    {t(linked.has(id) ? "ask.bookingLinked" : "ask.bookingOption", { name: fullName, date: format.calendarDate(date) })}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>
        )}
        {booking && <p className="text-13 break-words sm:col-span-2">{tripOf(booking).title}</p>}
        {chosen === WITHOUT && (
          <FormField
            id={fieldId("experienceId")}
            label={t("ask.experience")}
            required
            error={errors.experienceId}
            className="sm:col-span-2"
          >
            <ExperienceSelect {...a11y("experienceId")} value={experienceId} onChange={(value) => setField("experienceId", value)} />
          </FormField>
        )}
        <FormField id={fieldId("recipient")} label={t("ask.recipient")} required hint={t("ask.recipientHint")} error={errors.recipient}>
          <Input
            {...a11y("recipient", true)}
            autoComplete="off"
            maxLength={NAME_MAX}
            value={recipient}
            onChange={({ target }) => setField("recipient", target.value)}
          />
        </FormField>
        <FormField id={fieldId("locale")} label={t("ask.locale")} required hint={t("ask.localeHint")} error={errors.locale}>
          <Select value={locale} onValueChange={(value) => setField("locale", value)}>
            <SelectTrigger {...a11y("locale", true)}>
              <SelectValue placeholder={t("team.chooseLocale")} />
            </SelectTrigger>
            <SelectContent>
              {LOCALES.map((value) => (
                <SelectItem key={value} value={value}>
                  {tContent(`languages.${value}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FormField>
      </DialogBody>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="outline">{tc("actions.cancel")}</Button>
        </DialogClose>
        <Button type="submit" isLoading={isLoading}>
          {t("ask.save")}
        </Button>
      </DialogFooter>
    </DialogForm>
  );
}

/* ---------- the message ---------- */

const TEXT_ID = "review-link-text";

/** The link and its message, in the language of the traveller, to read again and send by hand. */
function SendStep({ link }: { link: ReviewInviteDTO }) {
  const { t } = useTranslation("testimonials");
  const format = useFormatters();
  const copyLink = useCopyLink();
  const tripOf = useTripName();
  const ready = linkMessage(link);
  const [text, setText] = useState(ready.text);
  const answer = { ...ready, text };
  const isLinkMissing = !text.includes(link.url);
  const phone = link.booking?.phone ?? null;
  const email = link.booking?.email;
  const canFindNumber = hasWhatsapp(phone);

  return (
    <>
      <DialogHeader>
        <DialogTitle className="wrap-anywhere">{t("send.title", { name: personOf(link) })}</DialogTitle>
        <DialogDescription>
          {tripOf(link).title} · {t("links.until", { date: format.date(link.expiresAt) })}
        </DialogDescription>
      </DialogHeader>
      <DialogBody className="grid content-start gap-3">
        <FormField
          id={TEXT_ID}
          label={t("send.text")}
          hint={t("send.textHint")}
          error={isLinkMissing ? t("send.linkMissing") : undefined}
        >
          <GrowingTextarea
            {...fieldA11y(TEXT_ID, { hint: true, error: isLinkMissing ? t("send.linkMissing") : undefined })}
            lang={link.locale}
            value={text}
            onChange={({ target }) => setText(target.value)}
          />
        </FormField>
        {isLinkMissing && (
          <Button variant="outline" className="justify-self-start" onClick={() => setText(ready.text)}>
            {t("send.restore")}
          </Button>
        )}
        <p className="text-xs text-muted-foreground">
          {t("send.byHand")} {!canFindNumber && t("send.pickContact")}
        </p>
      </DialogBody>
      <DialogFooter>
        <Button variant="outline" className="max-sm:basis-full!" onClick={() => void copyLink(link)}>
          <Copy aria-hidden="true" />
          {t("send.copy")}
        </Button>
        {email && (
          <Button asChild variant="outline" className="max-sm:basis-full">
            <a href={mailtoUrl(email, answer)}>
              <Mail aria-hidden="true" />
              {t("send.email")}
            </a>
          </Button>
        )}
        <Button asChild className="max-sm:basis-full">
          <a href={whatsappUrl(canFindNumber ? phone : "", text)} target="_blank" rel="noopener">
            <MessageCircle aria-hidden="true" />
            {t("send.whatsapp")}
          </a>
        </Button>
      </DialogFooter>
    </>
  );
}

/** Copies the address alone, for another way to send it. */
export function useCopyLink() {
  const { t } = useTranslation("testimonials");
  return async ({ url }: ReviewInviteDTO) => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success(t("send.copied"));
    } catch {
      toast.error(t("send.notCopied"));
    }
  };
}
