"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { FormField, focusFirstError } from "@/components/shared/form-field";
import { GrowingTextarea } from "@/components/shared/growing-textarea";
import { SwitchRow } from "@/components/shared/switch-row";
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
import { useWritingLocale } from "@/hooks/use-writing-locale";
import { bookableDays, NAME_MAX, NAME_MIN } from "@/modules/bookings/booking.rules";
import { adminCreateBookingSchema } from "@/modules/bookings/booking.schema";
import { tripNames } from "@/modules/bookings/trip-names";
import { namesOf } from "@/modules/shared/names";
import { useCreateBookingMutation } from "@/store/api/bookings-api";
import { useGetExperiencesQuery } from "@/store/api/experiences-api";
import { firstFieldErrors, getApiError } from "@/utils/api-error";
import { toStringList } from "@/utils/images";
import { clearError, fieldA11y, optionalText, validateWith, type FieldErrors } from "@/utils/validation";
import type { Person } from "./answer";

const FORM_ID = "add-booking";
/** In the order of the screen: the first one to correct receives the focus. */
const FIELDS = ["experienceId", "formula", "date", "adults", "children", "fullName", "phone", "email", "locale", "teamNote"] as const;
type Field = (typeof FIELDS)[number];
const fieldId = (field: Field) => `${FORM_ID}-${field}`;

type AddBookingDialogProps = {
  open: boolean;
  onClose: () => void;
  onAdded: (id: string) => void;
  /** Already known, when the booking comes from a message. */
  person?: Person;
};

/** A booking taken by the team: by phone, on WhatsApp or face to face. */
export function AddBookingDialog({ open, onClose, onAdded, person }: AddBookingDialogProps) {
  const { t } = useTranslation("bookings");
  const { t: tc } = useTranslation();

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      {/* A click beside the window must not lose what is typed. */}
      <DialogContent
        className="sm:max-w-xl"
        closeLabel={tc("actions.close")}
        onInteractOutside={(event) => event.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle>{t("add.title")}</DialogTitle>
          <DialogDescription>{t("add.description")}</DialogDescription>
        </DialogHeader>
        <AddBookingForm person={person} onAdded={onAdded} />
      </DialogContent>
    </Dialog>
  );
}

/** A trip whose options are still open. */
const NO_FORMULA = "none";

function AddBookingForm({ person, onAdded }: Pick<AddBookingDialogProps, "person" | "onAdded">) {
  const { t, i18n } = useTranslation("bookings");
  const { t: tc } = useTranslation();
  const { t: tContent } = useTranslation("content");
  const errorMessage = useErrorMessage();
  const [writing] = useWritingLocale();
  const { data: experiences = [], isLoading: isReading, error: readError } = useGetExperiencesQuery();
  const [createBooking, { isLoading }] = useCreateBookingMutation();
  const [errors, setErrors] = useState<FieldErrors>({});
  const [isConfirmed, setIsConfirmed] = useState(true);
  const [values, setValues] = useState<Record<Field, string>>({
    experienceId: "",
    formula: "",
    date: "",
    adults: "2",
    children: "0",
    fullName: person?.name ?? "",
    phone: person?.phone ?? "",
    email: person?.email ?? "",
    locale: person?.locale ?? (i18n.language === "en" ? "en" : "fr"),
    teamNote: "",
  });

  const experience = experiences.find(({ id }) => id === values.experienceId);
  const formulas = toStringList(experience?.formulas);
  const { first, last } = bookableDays();

  /** Said in the list of experiences when there is nothing to choose. */
  const emptyList = () => {
    if (isReading) return t("add.loading");
    return readError ? errorMessage(readError) : tc("states.noResultsTitle");
  };

  const setField = (field: Field, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => clearError(current, field));
  };
  const chooseExperience = (id: string) => {
    setField("experienceId", id);
    setField("formula", "");
  };
  /** Shows what to correct, in our words for the fields that have a rule of their own. */
  const showErrors = (found: FieldErrors) => {
    const { date, fullName, phone } = found;
    const sentences = {
      ...found,
      ...(date && { date: values.date ? t("add.errors.date") : tc("validation.required") }),
      ...(fullName && {
        fullName: values.fullName.trim() ? tc("validation.minLength", { min: NAME_MIN }) : tc("validation.required"),
      }),
      ...(phone && { phone: values.phone.trim() ? tc("validation.phone") : t("add.errors.contact") }),
    };
    setErrors(sentences);
    focusFirstError(FORM_ID, FIELDS, sentences);
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = validateWith(
      adminCreateBookingSchema,
      {
        ...values,
        formula: optionalText(values.formula),
        adults: values.adults === "" ? undefined : Number(values.adults),
        children: values.children === "" ? undefined : Number(values.children),
        date: optionalText(values.date),
        status: isConfirmed ? "CONFIRMED" : "PENDING",
      },
      tc,
    );
    if (!result.success) return showErrors(result.errors);
    try {
      const { id } = await createBooking(result.data).unwrap();
      toast.success(t("add.done"));
      onAdded(id);
    } catch (error) {
      showErrors(firstFieldErrors(getApiError(error).fieldErrors));
      toast.error(errorMessage(error));
    }
  };

  const a11y = (field: Field, hint = false) => fieldA11y(fieldId(field), { error: errors[field], hint });
  const input = (field: Field, hint = false) => ({
    ...a11y(field, hint),
    value: values[field],
    onChange: ({ target }: { target: { value: string } }) => setField(field, target.value),
  });

  return (
    <DialogForm noValidate onSubmit={(event) => void submit(event)}>
      <DialogBody className="grid content-start gap-4 sm:grid-cols-4">
        <FormField
          id={fieldId("experienceId")}
          label={t("add.experience")}
          required
          error={errors.experienceId}
          className="sm:col-span-4"
        >
          <Select value={values.experienceId} onValueChange={chooseExperience}>
            <SelectTrigger {...a11y("experienceId")}>
              <SelectValue placeholder={t("add.chooseExperience")} />
            </SelectTrigger>
            <SelectContent>
              {experiences.length === 0 && (
                <p role="status" className="px-2 py-1.5 text-13 text-muted-foreground">
                  {emptyList()}
                </p>
              )}
              {experiences.map((trip) => {
                const title = namesOf(trip)[writing];
                return (
                  <SelectItem key={trip.id} value={trip.id}>
                    {trip.published ? title : t("add.draft", { title })}
                  </SelectItem>
                );
              })}
            </SelectContent>
          </Select>
        </FormField>
        {formulas.length > 0 && (
          <FormField id={fieldId("formula")} label={t("add.formula")} error={errors.formula} className="sm:col-span-4">
            <Select
              value={values.formula || NO_FORMULA}
              onValueChange={(value) => setField("formula", value === NO_FORMULA ? "" : value)}
            >
              <SelectTrigger {...a11y("formula")}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NO_FORMULA}>{t("add.openFormula")}</SelectItem>
                {formulas.map((formula) => (
                  <SelectItem key={formula} value={formula}>
                    {experience && tripNames(experience, formula)[writing].formula}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>
        )}
        <FormField id={fieldId("date")} label={t("add.date")} required error={errors.date} className="sm:col-span-2">
          <Input type="date" min={first} max={last} {...input("date")} />
        </FormField>
        <FormField id={fieldId("adults")} label={t("add.adults")} required error={errors.adults}>
          <Input type="number" inputMode="numeric" min={1} max={50} {...input("adults")} />
        </FormField>
        <FormField id={fieldId("children")} label={t("add.children")} error={errors.children}>
          <Input type="number" inputMode="numeric" min={0} max={50} {...input("children")} />
        </FormField>
        <FormField
          id={fieldId("fullName")}
          label={t("add.fullName")}
          required
          error={errors.fullName}
          className="sm:col-span-4"
        >
          <Input autoComplete="off" maxLength={NAME_MAX} {...input("fullName")} />
        </FormField>
        <FormField
          id={fieldId("phone")}
          label={t("add.phone")}
          hint={t("add.phoneHint")}
          error={errors.phone}
          className="sm:col-span-2"
        >
          <Input type="tel" autoComplete="off" {...input("phone", true)} />
        </FormField>
        <FormField
          id={fieldId("email")}
          label={t("add.email")}
          hint={t("add.emailHint")}
          error={errors.email}
          className="sm:col-span-2"
        >
          <Input type="email" autoComplete="off" {...input("email", true)} />
        </FormField>
        <FormField
          id={fieldId("locale")}
          label={t("add.locale")}
          hint={t("add.localeHint")}
          className="sm:col-span-2"
        >
          <Select value={values.locale} onValueChange={(value) => setField("locale", value)}>
            <SelectTrigger {...a11y("locale", true)}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {LOCALES.map((locale) => (
                <SelectItem key={locale} value={locale}>
                  {tContent(`languages.${locale}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FormField>
        <div className="sm:col-span-4">
          <SwitchRow
            id={`${FORM_ID}-confirmed`}
            label={t("add.confirmed")}
            hint={t("add.confirmedHint")}
            checked={isConfirmed}
            onCheckedChange={setIsConfirmed}
          />
        </div>
        <FormField
          id={fieldId("teamNote")}
          label={t("note.label")}
          hint={t("note.hint")}
          error={errors.teamNote}
          className="sm:col-span-4"
        >
          <GrowingTextarea minRows={2} maxLength={2000} {...input("teamNote", true)} />
        </FormField>
      </DialogBody>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="outline">{tc("actions.cancel")}</Button>
        </DialogClose>
        <Button type="submit" isLoading={isLoading}>
          {t("add.save")}
        </Button>
      </DialogFooter>
    </DialogForm>
  );
}
