"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField, focusFirstError } from "@/components/shared/form-field";
import { PasswordInput } from "@/components/shared/password-input";
import { HOME_PATH } from "@/components/layout/nav-config";
import { useErrorMessage } from "@/hooks/use-error-message";
import { loginSchema } from "@/modules/auth/auth.schema";
import { useGetMeQuery, useLoginMutation, useLogoutMutation } from "@/store/api/auth-api";
import { baseApi } from "@/store/api/base-api";
import { useAppDispatch } from "@/store/hooks";
import { firstFieldErrors, getApiError } from "@/utils/api-error";
import { can } from "@/utils/permissions";
import { clearError, fieldA11y, validateWith, type FieldErrors } from "@/utils/validation";

const FORM_ID = "login";
const FIELDS = ["email", "password"] as const;

/** Only internal dashboard paths are accepted as a post-login destination. */
function nextPath() {
  const next = new URLSearchParams(window.location.search).get("next");
  return next && next.startsWith("/admin") && !next.startsWith("//") ? next : HOME_PATH;
}

export function LoginForm() {
  const { t } = useTranslation("auth");
  const { t: tc } = useTranslation();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const errorMessage = useErrorMessage();
  const [login, { isLoading }] = useLoginMutation();
  const [logout] = useLogoutMutation();
  // Already signed in (valid cookie)? Go straight to the dashboard. `isSuccess`
  // matters: after a 401, RTK Query still exposes the previous user as `data`.
  const { data: currentUser, isSuccess: hasSession } = useGetMeQuery();

  const [values, setValues] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (hasSession && currentUser && can(currentUser.role, "dashboard.access")) {
      router.replace(nextPath());
    }
  }, [hasSession, currentUser, router]);

  const update = (field: keyof typeof values, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => clearError(current, field));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isLoading) return;

    // Same schema as POST /api/auth/login.
    const result = validateWith(loginSchema, values, tc);
    if (!result.success) {
      setErrors(result.errors);
      focusFirstError(FORM_ID, FIELDS, result.errors);
      return;
    }

    setErrors({});
    setFormError(null);

    try {
      const user = await login(result.data).unwrap();
      if (!can(user.role, "dashboard.access")) {
        // The API accepts any account: close the session the dashboard cannot use.
        await logout().unwrap().catch(() => undefined);
        setFormError(t("login.forbiddenRole"));
        return;
      }
      // Drop anything cached for a previous session; the dashboard reloads /me.
      dispatch(baseApi.util.resetApiState());
      router.replace(nextPath());
    } catch (error) {
      const info = getApiError(error);
      if (info.code === "VALIDATION_ERROR") setErrors(firstFieldErrors(info.fieldErrors));
      setFormError(errorMessage(error));
    }
  };

  return (
    <form id={FORM_ID} noValidate onSubmit={handleSubmit} className="grid gap-4">
      {formError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-md border border-destructive/25 bg-destructive-subtle px-3 py-2.5 text-13 text-destructive"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {formError}
        </div>
      )}

      <FormField id={`${FORM_ID}-email`} label={t("login.email")} required error={errors.email}>
        <Input
          {...fieldA11y(`${FORM_ID}-email`, { error: errors.email })}
          type="email"
          autoComplete="email"
          inputMode="email"
          aria-required
          placeholder={t("login.emailPlaceholder")}
          value={values.email}
          onChange={(event) => update("email", event.target.value)}
          autoFocus
        />
      </FormField>

      <FormField id={`${FORM_ID}-password`} label={t("login.password")} required error={errors.password}>
        <PasswordInput
          {...fieldA11y(`${FORM_ID}-password`, { error: errors.password })}
          autoComplete="current-password"
          aria-required
          value={values.password}
          onChange={(event) => update("password", event.target.value)}
          showLabel={t("login.showPassword")}
          hideLabel={t("login.hidePassword")}
        />
      </FormField>

      <Button type="submit" isLoading={isLoading} className="mt-1 w-full">
        {t("login.submit")}
      </Button>
    </form>
  );
}
