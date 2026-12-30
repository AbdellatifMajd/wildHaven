"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { CharacterCounter, focusFirstError, FormField } from "@/components/shared/form-field";
import { GrowingTextarea } from "@/components/shared/growing-textarea";
import { RatingInput } from "@/components/shared/star-rating";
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
import { NAME_MAX } from "@/modules/bookings/booking.rules";
import { COUNTRY_MAX, TEXT_MAX } from "@/modules/testimonials/testimonial.rules";
import { createTestimonialSchema } from "@/modules/testimonials/testimonial.schema";
import { useCreateTestimonialMutation } from "@/store/api/testimonials-api";
import { firstFieldErrors, getApiError } from "@/utils/api-error";
import { clearError, fieldA11y, optionalText, validateWith, type FieldErrors } from "@/utils/validation";
import { ExperienceSelect } from "./experience-select";
import { GENERAL } from "./list-config";

const FORM_ID = "team-review";
/** In the order of the screen: the first one to correct receives the focus. */
const FIELDS = ["authorName", "country", "rating", "content", "locale", "experienceId"] as const;
type Field = (typeof FIELDS)[number];
const fieldId = (field: Field) => `${FORM_ID}-${field}`;

/** A language that the site does not have: nothing is stored. */
const OTHER = "other";

type TeamReviewDialogProps = { open: boolean; onClose: () => void };

/** A review given to the team, on a card or in a message, copied word for word. The site says so. */
export function TeamReviewDialog({ open, onClose }: TeamReviewDialogProps) {
  const { t } = useTranslation("testimonials");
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
          <DialogTitle>{t("team.title")}</DialogTitle>
          <DialogDescription>{t("team.description")}</DialogDescription>
        </DialogHeader>
        <TeamReviewForm onAdded={onClose} />
      </DialogContent>
    </Dialog>
  );
}

function TeamReviewForm({ onAdded }: { onAdded: () => void }) {
  const { t } = useTranslation("testimonials");
  const { t: tc } = useTranslation();
  const { t: tContent } = useTranslation("content");
  const errorMessage = useErrorMessage();
  const [createReview, { isLoading }] = useCreateTestimonialMutation();
  const [errors, setErrors] = useState<FieldErrors>({});
  const [rating, setRating] = useState(0);
  const [isPublished, setIsPublished] = useState(true);
  const [values, setValues] = useState({ authorName: "", country: "", content: "", locale: "", experienceId: GENERAL });

  const setField = (field: keyof typeof values, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => clearError(current, field));
  };
  const showErrors = (found: FieldErrors) => {
    setErrors(found);
    // The stars are a group: its first button takes the focus.
    if (FIELDS.find((field) => field in found) === "rating") {
      document.querySelector<HTMLElement>(`#${fieldId("rating")} button`)?.focus();
    } else focusFirstError(FORM_ID, FIELDS, found);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const { experienceId, locale } = values;
    const result = validateWith(
      createTestimonialSchema,
      {
        ...values,
        country: optionalText(values.country),
        rating: rating || undefined,
        locale: locale === OTHER ? undefined : locale,
        experienceId: experienceId === GENERAL ? undefined : experienceId,
        publish: isPublished,
      },
      tc,
    );
    if (!result.success) return showErrors({ ...result.errors, ...(locale === "" && { locale: tc("validation.required") }) });
    try {
      await createReview(result.data).unwrap();
      toast.success(t(isPublished ? "toasts.published" : "toasts.added"));
      onAdded();
    } catch (error) {
      showErrors(firstFieldErrors(getApiError(error).fieldErrors));
      toast.error(errorMessage(error));
    }
  };

  const a11y = (field: Field, hint = false) => fieldA11y(fieldId(field), { error: errors[field], hint });
  const input = (field: "authorName" | "country" | "content") => ({
    ...a11y(field),
    value: values[field],
    autoComplete: "off",
    onChange: ({ target }: { target: { value: string } }) => setField(field, target.value),
  });

  return (
    <DialogForm noValidate onSubmit={(event) => void submit(event)}>
      <DialogBody className="grid content-start gap-4 sm:grid-cols-2">
        <FormField id={fieldId("authorName")} label={t("team.authorName")} required error={errors.authorName}>
          <Input maxLength={NAME_MAX} {...input("authorName")} />
        </FormField>
        <FormField id={fieldId("country")} label={t("team.country")} error={errors.country}>
          <Input maxLength={COUNTRY_MAX} {...input("country")} />
        </FormField>
        <FormField
          id={fieldId("rating")}
          label={t("team.rating")}
          labelFor={null}
          required
          hint={t("team.ratingHint")}
          error={errors.rating}
          className="sm:col-span-2"
        >
          <RatingInput
            id={fieldId("rating")}
            value={rating}
            onChange={(value) => {
              setRating(value);
              setErrors((current) => clearError(current, "rating"));
            }}
            invalid={!!errors.rating}
            describedBy={a11y("rating", true)["aria-describedby"]}
          />
        </FormField>
        <FormField
          id={fieldId("content")}
          label={t("team.content")}
          required
          error={errors.content}
          aside={<CharacterCounter count={values.content.length} max={TEXT_MAX} />}
          className="sm:col-span-2"
        >
          <GrowingTextarea minRows={4} lang={LOCALES.find((locale) => locale === values.locale)} {...input("content")} />
        </FormField>
        <FormField id={fieldId("locale")} label={t("team.locale")} required error={errors.locale}>
          <Select value={values.locale} onValueChange={(value) => setField("locale", value)}>
            <SelectTrigger {...a11y("locale")}>
              <SelectValue placeholder={t("team.chooseLocale")} />
            </SelectTrigger>
            <SelectContent>
              {LOCALES.map((locale) => (
                <SelectItem key={locale} value={locale}>
                  {tContent(`languages.${locale}`)}
                </SelectItem>
              ))}
              <SelectItem value={OTHER}>{t("team.otherLocale")}</SelectItem>
            </SelectContent>
          </Select>
        </FormField>
        <FormField id={fieldId("experienceId")} label={t("team.experience")} error={errors.experienceId}>
          <ExperienceSelect
            {...a11y("experienceId")}
            value={values.experienceId}
            onChange={(value) => setField("experienceId", value)}
            hasGeneral
          />
        </FormField>
        <div className="sm:col-span-2">
          <SwitchRow
            id={`${FORM_ID}-publish`}
            label={t("team.publish")}
            hint={t("team.publishHint")}
            checked={isPublished}
            onCheckedChange={setIsPublished}
          />
        </div>
      </DialogBody>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="outline">{tc("actions.cancel")}</Button>
        </DialogClose>
        <Button type="submit" isLoading={isLoading}>
          {t(isPublished ? "team.saveAndPublish" : "team.save")}
        </Button>
      </DialogFooter>
    </DialogForm>
  );
}
