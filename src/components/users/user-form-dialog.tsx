"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { RadioOptions } from "@/components/shared/radio-options";
import { ACCOUNT } from "@/components/layout/nav-config";
import { FormField, focusFirstError } from "@/components/shared/form-field";
import { LineField } from "@/components/shared/line-field";
import { PasswordInput } from "@/components/shared/password-input";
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
import { useErrorMessage } from "@/hooks/use-error-message";
import { createUserSchema, updateUserSchema } from "@/modules/users/user.schema";
import { useCreateUserMutation, useUpdateUserMutation } from "@/store/api/users-api";
import type { Role, UserDTO } from "@/types/entities";
import { firstFieldErrors, getApiError } from "@/utils/api-error";
import { hasChanges } from "@/utils/diff";
import { clearError, fieldA11y, optionalText, validateWith, type FieldErrors } from "@/utils/validation";
import { GIVEN_ROLES } from "./list-config";

const FORM_ID = "user";
/** In the order of the screen: the first one to correct receives the focus. */
const FIELDS = ["name", "email", "role", "password"] as const;
const fieldId = (field: (typeof FIELDS)[number]) => `${FORM_ID}-${field}`;

type FormProps = {
  /** Null: a new account. */
  user: UserDTO | null;
  /** Their own account: the password is changed in "Mon compte", where the session goes on. */
  isSelf: boolean;
  /** Why the role cannot be changed. */
  roleLock: string | null;
};

type UserFormDialogProps = FormProps & { open: boolean; onClose: () => void };

export function UserFormDialog({ open, onClose, user, isSelf, roleLock }: UserFormDialogProps) {
  const { t } = useTranslation("users");
  const { t: tc } = useTranslation();
  /** Something is typed: only a button closes the window. */
  const isTyped = useRef(false);

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent
        className="sm:max-w-lg"
        closeLabel={tc("actions.close")}
        onInteractOutside={(event) => event.preventDefault()}
        onEscapeKeyDown={(event) => isTyped.current && event.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle>{user ? t("form.editTitle", { name: user.name }) : t("form.createTitle")}</DialogTitle>
          <DialogDescription>{t(isSelf ? "form.ownDescription" : user ? "form.editDescription" : "form.createDescription")}</DialogDescription>
        </DialogHeader>
        <UserForm user={user} isSelf={isSelf} roleLock={roleLock} onDone={onClose} onTyping={(isTyping) => (isTyped.current = isTyping)} />
      </DialogContent>
    </Dialog>
  );
}

type Values = { name: string; email: string; password: string; role: Role };

function UserForm({ user, isSelf, roleLock, onDone, onTyping }: FormProps & { onDone: () => void; onTyping: (isTyping: boolean) => void }) {
  const { t } = useTranslation("users");
  const { t: tc } = useTranslation();
  const errorMessage = useErrorMessage();
  const [values, setValues] = useState<Values>({
    name: user?.name ?? "",
    email: user?.email ?? "",
    password: "",
    role: user?.role ?? "EDITOR",
  });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [createUser, createState] = useCreateUserMutation();
  const [updateUser, updateState] = useUpdateUserMutation();
  const isSaving = createState.isLoading || updateState.isLoading;

  const setField = <K extends keyof Values>(field: K, value: Values[K]) => {
    onTyping(true);
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => clearError(current, field));
  };

  const showErrors = (found: FieldErrors) => {
    setErrors(found);
    focusFirstError(FORM_ID, FIELDS, found);
  };

  const finish = (message: string) => {
    onTyping(false);
    toast.success(message);
    onDone();
  };

  const add = async () => {
    const result = validateWith(createUserSchema, values, tc);
    if (!result.success) return showErrors(result.errors);
    await createUser(result.data).unwrap();
    finish(t("toasts.created"));
  };

  const save = async (stored: UserDTO) => {
    const result = validateWith(updateUserSchema, { ...values, password: optionalText(values.password) }, tc);
    if (!result.success) return showErrors(result.errors);
    const { password, name, email, role } = result.data;
    const changes = {
      ...(name !== stored.name && { name }),
      ...(email !== stored.email && { email }),
      ...(role !== stored.role && { role }),
      ...(password && { password }),
    };
    if (!hasChanges(changes)) return void toast.info(tc("toasts.noChanges"));
    await updateUser({ id: stored.id, changes }).unwrap();
    finish(t("toasts.updated"));
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (isSaving) return;
    try {
      await (user ? save(user) : add());
    } catch (error) {
      const { code, fieldErrors } = getApiError(error);
      const found = code === "CONFLICT" ? { email: t("form.emailUsed") } : firstFieldErrors(fieldErrors);
      showErrors(found);
      if (!hasChanges(found)) toast.error(errorMessage(error));
    }
  };

  const passwordId = fieldId("password");

  return (
    <DialogForm id={FORM_ID} noValidate onSubmit={(event) => void submit(event)}>
      <DialogBody className="grid content-start gap-5">
        <LineField
          id={fieldId("name")}
          label={t("form.name")}
          required
          maxLength={191}
          value={values.name}
          error={errors.name}
          onChange={(name) => setField("name", name)}
        />
        <LineField
          id={fieldId("email")}
          label={t("form.email")}
          required
          type="email"
          maxLength={191}
          value={values.email}
          error={errors.email}
          onChange={(email) => setField("email", email)}
        />
        {roleLock ? (
          <div className="grid gap-1 text-13">
            <p>
              <span className="font-medium">{t("form.role")}</span> · {tc(`roles.${values.role}`)}
            </p>
            <p className="text-foreground-secondary">{roleLock}</p>
          </div>
        ) : (
          <RadioOptions
            id={fieldId("role")}
            label={t("form.role")}
            hint={values.role === "USER" ? t("roles.USER") : undefined}
            error={errors.role}
            options={GIVEN_ROLES.map((role) => ({ value: role, label: tc(`roles.${role}`), description: t(`roles.${role}`) }))}
            value={values.role === "USER" ? null : values.role}
            onChange={(role) => setField("role", role)}
          />
        )}
        {isSelf ? (
          <p className="text-13 text-foreground-secondary">
            {t("form.ownPassword")}{" "}
            <Link href={ACCOUNT.href} className="font-medium text-foreground underline underline-offset-2" onClick={onDone}>
              {t("account.title")}
            </Link>
            .
          </p>
        ) : (
          <FormField
            id={passwordId}
            label={t(user ? "form.newPassword" : "form.password")}
            required={!user}
            hint={t(user ? "form.newPasswordHint" : "form.passwordHint")}
            error={errors.password}
          >
            <PasswordInput
              {...fieldA11y(passwordId, { error: errors.password, hint: true })}
              autoComplete="new-password"
              value={values.password}
              onChange={(event) => setField("password", event.target.value)}
              showLabel={t("form.showPassword")}
              hideLabel={t("form.hidePassword")}
            />
          </FormField>
        )}
      </DialogBody>
      <DialogFooter>
        <DialogClose asChild>
          <Button type="button" variant="outline" disabled={isSaving}>
            {tc("actions.cancel")}
          </Button>
        </DialogClose>
        <Button type="submit" isLoading={isSaving}>
          {t(user ? "form.submitEdit" : "form.submitCreate")}
        </Button>
      </DialogFooter>
    </DialogForm>
  );
}
