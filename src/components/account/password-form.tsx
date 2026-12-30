"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { FormField, focusFirstError } from "@/components/shared/form-field";
import { FormSection } from "@/components/shared/form-section";
import { PasswordInput } from "@/components/shared/password-input";
import { Button } from "@/components/ui/button";
import { useErrorMessage } from "@/hooks/use-error-message";
import { ownPasswordSchema } from "@/modules/users/user.schema";
import { useChangeMyPasswordMutation } from "@/store/api/auth-api";
import { firstFieldErrors, getApiError } from "@/utils/api-error";
import { clearError, fieldA11y, validateWith, type FieldErrors } from "@/utils/validation";

const FORM_ID = "account";
const FIELDS = ["currentPassword", "newPassword"] as const;
type Field = (typeof FIELDS)[number];
const EMPTY: Record<Field, string> = { currentPassword: "", newPassword: "" };

/** `email`: tells the password manager of the browser which account it is. */
export function PasswordForm({ email }: { email: string }) {
  const { t } = useTranslation("users");
  const { t: tc } = useTranslation();
  const errorMessage = useErrorMessage();
  const [changePassword, { isLoading }] = useChangeMyPasswordMutation();
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState<FieldErrors>({});

  const showErrors = (found: FieldErrors) => {
    setErrors(found);
    focusFirstError(FORM_ID, FIELDS, found);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const result = validateWith(ownPasswordSchema, values, tc);
    if (!result.success) return showErrors(result.errors);
    try {
      await changePassword(result.data).unwrap();
      setValues(EMPTY);
      setErrors({});
      toast.success(t("account.passwordSaved"));
    } catch (failure) {
      const { code, fieldErrors } = getApiError(failure);
      if (code === "WRONG_PASSWORD") return showErrors({ currentPassword: t("account.wrongPassword") });
      showErrors(firstFieldErrors(fieldErrors));
      toast.error(errorMessage(failure, { TOO_MANY_REQUESTS: t("account.tooMany") }));
    }
  };

  const field = (name: Field, hint?: string) => {
    const id = `${FORM_ID}-${name}`;
    return (
      <FormField id={id} label={t(`account.${name}`)} required hint={hint} error={errors[name]}>
        <PasswordInput
          {...fieldA11y(id, { error: errors[name], hint: !!hint })}
          autoComplete={name === "newPassword" ? "new-password" : "current-password"}
          value={values[name]}
          onChange={(event) => {
            setValues((current) => ({ ...current, [name]: event.target.value }));
            setErrors((current) => clearError(current, name));
          }}
          showLabel={t("form.showPassword")}
          hideLabel={t("form.hidePassword")}
        />
      </FormField>
    );
  };

  return (
    <FormSection title={t("account.password")} description={t("account.passwordDescription")}>
      <form id={FORM_ID} noValidate onSubmit={(event) => void submit(event)} className="grid grid-cols-1 gap-4">
        <input type="email" name="username" autoComplete="username" value={email} readOnly hidden />
        {field("currentPassword")}
        {field("newPassword", t("form.passwordRule"))}
        <Button type="submit" isLoading={isLoading} className="justify-self-start max-sm:w-full">
          {t("account.savePassword")}
        </Button>
      </form>
    </FormSection>
  );
}
