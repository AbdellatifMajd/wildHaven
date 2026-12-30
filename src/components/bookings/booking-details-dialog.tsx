"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { DetailList } from "@/components/shared/detail-list";
import { FormField } from "@/components/shared/form-field";
import { GrowingTextarea } from "@/components/shared/growing-textarea";
import type { RowAction } from "@/components/shared/row-actions";
import { BOOKING_TONES, StatusBadge } from "@/components/shared/status-badge";
import { isLocale } from "@/components/site/i18n/config";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useErrorMessage } from "@/hooks/use-error-message";
import { useFormatters } from "@/hooks/use-formatters";
import { useTripName } from "@/hooks/use-trip-name";
import { useUpdateBookingMutation } from "@/store/api/bookings-api";
import type { BookingDTO, BookingStatus } from "@/types/entities";
import { cn } from "@/utils/cn";
import { telHref } from "@/utils/phone";
import { fieldA11y } from "@/utils/validation";
import { ANSWER_KINDS, bookingAnswer, KIND_OF_STATUS, travellerOf, type AnswerKind } from "./answer";
import { AnswerPanel } from "./answer-panel";
import { ParticipantsSummary } from "./participants-summary";

type BookingDetailsDialogProps = {
  booking: BookingDTO;
  open: boolean;
  onClose: () => void;
  /** Confirm, put back to waiting, cancel: those that this booking allows. */
  actions: readonly RowAction[];
};

const LINK = "break-all underline underline-offset-4 hover:no-underline";

/** One booking: what was asked, the answer ready to be sent, and the note of the team. */
export function BookingDetailsDialog({ booking, open, onClose, actions }: BookingDetailsDialogProps) {
  const { t } = useTranslation("bookings");
  const { t: tc } = useTranslation();
  const format = useFormatters();
  const [received, changed] = [booking.createdAt, booking.updatedAt].map(format.dateTime);

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-2xl" closeLabel={tc("actions.close")}>
        <DialogHeader>
          <DialogTitle className="flex flex-wrap items-center gap-2">
            {t("details.title", { name: booking.fullName })}
            <StatusBadge tone={BOOKING_TONES[booking.status]}>{t(`status.${booking.status}`)}</StatusBadge>
          </DialogTitle>
          <DialogDescription className="tabular-nums">
            {booking.reference} · {t("details.received", { date: received })}
            {changed !== received && <> · {t("details.changed", { date: changed })}</>}
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="grid gap-6">
          <Request booking={booking} />
          <BookingAnswer booking={booking} />
          <TeamNote booking={booking} isOpen={open} />
        </DialogBody>
        <DialogFooter>
          {actions.map(({ key, label, icon: Icon, onSelect, destructive, disabled }) => (
            <Button
              key={key}
              variant={key === "confirm" ? "default" : "outline"}
              className={cn(
                "max-sm:basis-full!",
                destructive && "text-destructive hover:text-destructive sm:order-first sm:mr-auto",
              )}
              disabled={disabled}
              onClick={onSelect}
            >
              {Icon && <Icon aria-hidden="true" />}
              {label}
            </Button>
          ))}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Request({ booking }: { booking: BookingDTO }) {
  const { t } = useTranslation("bookings");
  const { t: tContent } = useTranslation("content");
  const { t: tExperiences } = useTranslation("experiences");
  const format = useFormatters();
  const { email, phone, locale, experience, date, message } = booking;
  const { title, formula } = useTripName()(booking);
  const contacts = [
    { label: t("details.phone"), text: phone, href: telHref(phone) },
    { label: t("details.email"), text: email, href: `mailto:${email}` },
  ].filter(({ text }) => text);

  return (
    <DetailList
      items={[
        {
          label: t("details.experience"),
          value: (
            <>
              {title}
              <span className="block text-xs text-muted-foreground">{formula ?? tExperiences(`types.${experience.type}`)}</span>
            </>
          ),
        },
        {
          label: t("details.language"),
          value: isLocale(locale) ? tContent(`languages.${locale}`) : t("details.unknownLanguage"),
        },
        { label: t("details.date"), value: format.calendarDate(date) },
        { label: t("details.participants"), value: <ParticipantsSummary booking={booking} /> },
        ...contacts.map(({ label, text, href }) => ({
          label,
          value: (
            <a href={href} className={LINK}>
              {text}
            </a>
          ),
        })),
        ...(message
          ? [{ label: t("details.message"), value: <span className="whitespace-pre-wrap">{message}</span>, wide: true }]
          : []),
      ]}
    />
  );
}

/** The text follows the status of the booking, until another one is chosen. */
function BookingAnswer({ booking }: { booking: BookingDTO }) {
  const { t } = useTranslation("bookings");
  const [updateBooking] = useUpdateBookingMutation();
  const [choice, setChoice] = useState<{ status: BookingStatus; kind: AnswerKind } | null>(null);
  const { status } = booking;
  const kind = choice?.status === status ? choice.kind : KIND_OF_STATUS[status];
  /** The traveller would read that it is confirmed, or cancelled, and the dashboard would not say so. */
  const isAhead = kind !== "question" && kind !== KIND_OF_STATUS[status];
  const templateId = "booking-answer-template";

  const choose = (value: string) => {
    const next = ANSWER_KINDS.find((item) => item === value);
    if (next) setChoice({ status, kind: next });
  };

  return (
    <AnswerPanel
      id="booking-answer"
      person={travellerOf(booking)}
      template={kind}
      write={(locale) => bookingAnswer(booking, kind, locale)}
      onPhone={(phone) => updateBooking({ id: booking.id, changes: { phone } }).unwrap()}
    >
      <FormField
        id={templateId}
        label={t("answer.template")}
        hint={isAhead && t("answer.otherStatus", { status: t(`status.${status}`) })}
      >
        <Select value={kind} onValueChange={choose}>
          <SelectTrigger {...fieldA11y(templateId, { hint: isAhead })}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {ANSWER_KINDS.map((item) => (
              <SelectItem key={item} value={item}>
                {t(`answer.templates.${item}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </FormField>
    </AnswerPanel>
  );
}

/** What the team wants to remember. Saved when the window closes too: nothing typed is lost. */
function TeamNote({ booking, isOpen }: { booking: BookingDTO; isOpen: boolean }) {
  const { t } = useTranslation("bookings");
  const errorMessage = useErrorMessage();
  const [updateBooking, { isLoading }] = useUpdateBookingMutation();
  const [typed, setTyped] = useState<string | null>(null);
  const saved = booking.teamNote ?? "";
  const note = typed ?? saved;
  const isChanged = note.trim() !== saved;

  const send = async () => {
    try {
      await updateBooking({ id: booking.id, changes: { teamNote: note } }).unwrap();
      toast.success(t("note.saved"));
      return true;
    } catch (error) {
      toast.error(errorMessage(error));
      return false;
    }
  };
  const save = async () => {
    if (await send()) setTyped((now) => (now === note ? null : now));
  };

  const saveOnClose = useEffectEvent(() => {
    if (isChanged) void send();
  });
  useEffect(() => {
    if (!isOpen) saveOnClose();
  }, [isOpen]);

  return (
    <div className="grid gap-2">
      <FormField id="booking-note" label={t("note.label")} hint={t("note.hint")}>
        <GrowingTextarea
          {...fieldA11y("booking-note", { hint: true })}
          minRows={2}
          maxLength={2000}
          value={note}
          onChange={({ target }) => setTyped(target.value)}
        />
      </FormField>
      {isChanged && (
        <Button variant="outline" className="justify-self-start" isLoading={isLoading} onClick={() => void save()}>
          {t("note.save")}
        </Button>
      )}
    </div>
  );
}
