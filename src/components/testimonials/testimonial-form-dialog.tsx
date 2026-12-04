"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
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
import { Textarea } from "@/components/ui/textarea";
import { CharacterCounter, FormField, focusFirstError } from "@/components/shared/form-field";
import { RatingInput } from "@/components/shared/star-rating";
import { useErrorMessage } from "@/hooks/use-error-message";
import {
  adminCreateTestimonialSchema,
  testimonialStatuses,
} from "@/modules/testimonials/testimonial.schema";
import {
  useCreateTestimonialMutation,
  useUpdateTestimonialMutation,
} from "@/store/api/testimonials-api";
import type { TestimonialDTO, TestimonialStatus } from "@/types/entities";
import { firstFieldErrors, getApiError } from "@/utils/api-error";
import { changedFields, hasChanges } from "@/utils/diff";
import { clearError, fieldA11y, optionalText, validateWith, type FieldErrors } from "@/utils/validation";

const FORM_ID = "testimonial";
const FIELDS = ["authorName", "country", "rating", "content", "experienceId", "status"] as const;
const CONTENT_MAX = 2000;
/** Radix Select cannot use "" as a value. */
const NO_EXPERIENCE = "none";
const fieldId = (field: string) => `${FORM_ID}-${field}`;

type ExperienceOption = { id: string; title: string };

type TestimonialFormDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Present in edit mode. */
  testimonial: TestimonialDTO | null;
  experiences: readonly ExperienceOption[];
};

export function TestimonialFormDialog({
  open,
  onOpenChange,
  testimonial,
  experiences,
}: TestimonialFormDialogProps) {
  const { t } = useTranslation("testimonials");
  const { t: tc } = useTranslation();
  const isEdit = testimonial !== null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg" closeLabel={tc("actions.close")}>
        <DialogHeader>
          <DialogTitle>{t(isEdit ? "form.editTitle" : "form.createTitle")}</DialogTitle>
          <DialogDescription>{t(isEdit ? "form.editDescription" : "form.createDescription")}</DialogDescription>
        </DialogHeader>
        {/* Content unmounts when the dialog closes: the form starts fresh on every opening. */}
        <TestimonialForm
          testimonial={testimonial}
          experiences={experiences}
          onDone={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}

type FormValues = {
  authorName: string;
  country: string;
  rating: number;
  content: string;
  experienceId: string;
  status: TestimonialStatus;
};

const toValues = (testimonial: TestimonialDTO | null): FormValues => ({
  authorName: testimonial?.authorName ?? "",
  country: testimonial?.country ?? "",
  rating: testimonial?.rating ?? 0,
  content: testimonial?.content ?? "",
  experienceId: testimonial?.experienceId ?? "",
  status: testimonial?.status ?? "PENDING",
});

function TestimonialForm({
  testimonial,
  experiences,
  onDone,
}: {
  testimonial: TestimonialDTO | null;
  experiences: readonly ExperienceOption[];
  onDone: () => void;
}) {
  const { t } = useTranslation("testimonials");
  const { t: tc } = useTranslation();
  const errorMessage = useErrorMessage();
  const [values, setValues] = useState<FormValues>(() => toValues(testimonial));
  const [errors, setErrors] = useState<FieldErrors>({});
  const [createTestimonial, createState] = useCreateTestimonialMutation();
  const [updateTestimonial, updateState] = useUpdateTestimonialMutation();
  const isSubmitting = createState.isLoading || updateState.isLoading;
  // PATCH cannot set experienceId back to null: a linked testimonial stays linked.
  const experienceLocked = testimonial?.experienceId != null;

  const setField = <K extends keyof FormValues>(field: K, value: FormValues[K]) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => clearError(current, field));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;

    // Same schema as POST /api/admin/testimonials.
    const result = validateWith(
      adminCreateTestimonialSchema,
      {
        authorName: values.authorName,
        country: optionalText(values.country),
        rating: values.rating || undefined,
        content: values.content,
        experienceId: values.experienceId || undefined,
        status: values.status,
      },
      tc,
    );
    if (!result.success) {
      setErrors(result.errors);
      focusFirstError(FORM_ID, FIELDS, result.errors);
      return;
    }

    try {
      if (!testimonial) {
        await createTestimonial(result.data).unwrap();
        toast.success(t("toasts.created"));
      } else {
        const { experienceId, ...changes } = changedFields(
          {
            authorName: testimonial.authorName,
            country: testimonial.country ?? "",
            rating: testimonial.rating,
            content: testimonial.content,
            experienceId: testimonial.experienceId ?? "",
            status: testimonial.status,
          },
          {
            authorName: result.data.authorName,
            country: result.data.country ?? "",
            rating: result.data.rating,
            content: result.data.content,
            experienceId: result.data.experienceId ?? "",
            status: result.data.status ?? testimonial.status,
          },
        );
        const payload = experienceId ? { ...changes, experienceId } : changes;
        if (!hasChanges(payload)) {
          toast.info(tc("toasts.noChanges"));
          return;
        }
        await updateTestimonial({ id: testimonial.id, changes: payload }).unwrap();
        toast.success(t("toasts.updated"));
      }
      onDone();
    } catch (error) {
      const info = getApiError(error);
      if (info.code === "VALIDATION_ERROR") setErrors(firstFieldErrors(info.fieldErrors));
      toast.error(errorMessage(error));
    }
  };

  return (
    <DialogForm id={FORM_ID} noValidate onSubmit={handleSubmit}>
      <DialogBody className="grid gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField id={fieldId("authorName")} label={t("form.fields.authorName")} required error={errors.authorName}>
            <Input
              {...fieldA11y(fieldId("authorName"), { error: errors.authorName })}
              aria-required
              value={values.authorName}
              onChange={(event) => setField("authorName", event.target.value)}
              maxLength={80}
            />
          </FormField>
          <FormField id={fieldId("country")} label={t("form.fields.country")} error={errors.country}>
            <Input
              {...fieldA11y(fieldId("country"), { error: errors.country })}
              value={values.country}
              onChange={(event) => setField("country", event.target.value)}
              placeholder={t("form.fields.countryPlaceholder")}
              maxLength={60}
            />
          </FormField>
        </div>

        <FormField id={fieldId("rating")} label={t("form.fields.rating")} required error={errors.rating}>
          <RatingInput
            id={fieldId("rating")}
            value={values.rating}
            onChange={(rating) => setField("rating", rating)}
            invalid={Boolean(errors.rating)}
            describedBy={errors.rating ? `${fieldId("rating")}-error` : undefined}
          />
        </FormField>

        <FormField
          id={fieldId("content")}
          label={t("form.fields.content")}
          required
          error={errors.content}
          aside={<CharacterCounter count={values.content.length} max={CONTENT_MAX} />}
        >
          <Textarea
            {...fieldA11y(fieldId("content"), { error: errors.content })}
            aria-required
            rows={5}
            value={values.content}
            onChange={(event) => setField("content", event.target.value)}
          />
        </FormField>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            id={fieldId("experienceId")}
            label={t("form.fields.experience")}
            hint={experienceLocked ? t("form.experienceLocked") : undefined}
            error={errors.experienceId}
          >
            <Select
              value={values.experienceId || NO_EXPERIENCE}
              onValueChange={(value) => setField("experienceId", value === NO_EXPERIENCE ? "" : value)}
            >
              <SelectTrigger
                {...fieldA11y(fieldId("experienceId"), {
                  error: errors.experienceId,
                  hint: experienceLocked,
                })}
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NO_EXPERIENCE} disabled={experienceLocked}>
                  {t("form.fields.noExperience")}
                </SelectItem>
                {experiences.map((experience) => (
                  <SelectItem key={experience.id} value={experience.id}>
                    {experience.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>

          <FormField id={fieldId("status")} label={t("form.fields.status")} error={errors.status}>
            <Select
              value={values.status}
              onValueChange={(value) => {
                const status = testimonialStatuses.find((item) => item === value);
                if (status) setField("status", status);
              }}
            >
              <SelectTrigger {...fieldA11y(fieldId("status"), { error: errors.status })}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {testimonialStatuses.map((status) => (
                  <SelectItem key={status} value={status}>
                    {t(`status.${status}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>
        </div>
      </DialogBody>

      <DialogFooter>
        <DialogClose asChild>
          <Button type="button" variant="outline" disabled={isSubmitting}>
            {tc("actions.cancel")}
          </Button>
        </DialogClose>
        <Button type="submit" isLoading={isSubmitting}>
          {t(testimonial ? "form.submitEdit" : "form.submitCreate")}
        </Button>
      </DialogFooter>
    </DialogForm>
  );
}
