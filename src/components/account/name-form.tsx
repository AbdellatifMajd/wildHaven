"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { FormSection } from "@/components/shared/form-section";
import { LineField } from "@/components/shared/line-field";
import { Button } from "@/components/ui/button";
import { useErrorMessage } from "@/hooks/use-error-message";
import { ownNameSchema } from "@/modules/users/user.schema";
import { useUpdateMyNameMutation } from "@/store/api/auth-api";
import type { UserDTO } from "@/types/entities";
import { validateWith } from "@/utils/validation";

const ID = "account-name";

export function NameForm({ user }: { user: UserDTO }) {
  const { t } = useTranslation("users");
  const { t: tc } = useTranslation();
  const errorMessage = useErrorMessage();
  const [saveName, { isLoading }] = useUpdateMyNameMutation();
  const [name, setName] = useState(user.name);
  const [error, setError] = useState<string>();

  const refuse = (message: string) => {
    setError(message);
    document.getElementById(ID)?.focus();
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const result = validateWith(ownNameSchema, { name }, tc);
    if (!result.success) return refuse(result.errors.name);
    if (result.data.name === user.name) return void toast.info(tc("toasts.noChanges"));
    try {
      const saved = await saveName(result.data).unwrap();
      setName(saved.name);
      toast.success(t("account.nameSaved"));
    } catch (failure) {
      toast.error(errorMessage(failure));
    }
  };

  return (
    <FormSection title={t("account.identity")}>
      <form noValidate onSubmit={(event) => void submit(event)} className="grid grid-cols-1 gap-4">
        <LineField
          id={ID}
          label={t("form.name")}
          hint={t("account.nameHint")}
          required
          autoComplete="name"
          maxLength={191}
          value={name}
          error={error}
          onChange={(next) => {
            setName(next);
            setError(undefined);
          }}
        />
        <dl className="grid grid-cols-1 gap-3 text-13 sm:grid-cols-2">
          <Fact label={t("form.email")} value={user.email} hint={t(user.role === "ADMIN" ? "account.emailHintAdmin" : "account.emailHint")} />
          <Fact label={t("form.role")} value={tc(`roles.${user.role}`)} hint={t(`roles.${user.role}`)} />
        </dl>
        <Button type="submit" isLoading={isLoading} className="justify-self-start max-sm:w-full">
          {t("account.saveName")}
        </Button>
      </form>
    </FormSection>
  );
}

function Fact({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="min-w-0">
      <dt className="font-medium">{label}</dt>
      <dd className="mt-0.5 break-words">{value}</dd>
      <dd className="mt-0.5 text-xs text-muted-foreground">{hint}</dd>
    </div>
  );
}
