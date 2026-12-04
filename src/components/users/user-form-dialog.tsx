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
import { FormField, focusFirstError } from "@/components/shared/form-field";
import { PasswordInput } from "@/components/shared/password-input";
import { useErrorMessage } from "@/hooks/use-error-message";
import { useCreateUserMutation, useUpdateUserMutation } from "@/store/api/users-api";
import { ROLES, type Role, type UserDTO } from "@/types/entities";
import { firstFieldErrors, getApiError } from "@/utils/api-error";
import { changedFields, hasChanges } from "@/utils/diff";
import { clearError, fieldA11y, optionalText, validateWith, type FieldErrors } from "@/utils/validation";
import { userSchema, userUpdateSchema } from "./user-schema";

const FORM_ID = "user";
const FIELDS = ["name", "email", "password", "role"] as const;
const fieldId = (field: string) => `${FORM_ID}-${field}`;

type UserFormDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Present in edit mode. */
  user: UserDTO | null;
  /** Reason why the role cannot be changed (self, last administrator). */
  roleLockReason: string | null;
};

export function UserFormDialog({ open, onOpenChange, user, roleLockReason }: UserFormDialogProps) {
  const { t } = useTranslation("users");
  const { t: tc } = useTranslation();
  const isEdit = user !== null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md" closeLabel={tc("actions.close")}>
        <DialogHeader>
          <DialogTitle>{t(isEdit ? "form.editTitle" : "form.createTitle")}</DialogTitle>
          <DialogDescription>{t(isEdit ? "form.editDescription" : "form.createDescription")}</DialogDescription>
        </DialogHeader>
        <UserForm user={user} roleLockReason={roleLockReason} onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

type FormValues = { name: string; email: string; password: string; role: Role };

function UserForm({
  user,
  roleLockReason,
  onDone,
}: {
  user: UserDTO | null;
  roleLockReason: string | null;
  onDone: () => void;
}) {
  const { t } = useTranslation("users");
  const { t: tc } = useTranslation();
  const errorMessage = useErrorMessage();
  const [values, setValues] = useState<FormValues>({
    name: user?.name ?? "",
    email: user?.email ?? "",
    password: "",
    role: user?.role ?? "EDITOR",
  });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [createUser, createState] = useCreateUserMutation();
  const [updateUser, updateState] = useUpdateUserMutation();
  const isSubmitting = createState.isLoading || updateState.isLoading;

  const setField = <K extends keyof FormValues>(field: K, value: FormValues[K]) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => clearError(current, field));
  };

  const showErrors = (fieldErrors: FieldErrors) => {
    setErrors(fieldErrors);
    focusFirstError(FORM_ID, FIELDS, fieldErrors);
  };

  const submitCreate = async () => {
    const result = validateWith(userSchema, values, tc);
    if (!result.success) return showErrors(result.errors);
    await createUser(result.data).unwrap();
    toast.success(t("toasts.created"));
    onDone();
  };

  const submitUpdate = async (current: UserDTO) => {
    // An empty password keeps the current one: it is never sent.
    const result = validateWith(
      userUpdateSchema,
      { name: values.name, email: values.email, role: values.role, password: optionalText(values.password) },
      tc,
    );
    if (!result.success) return showErrors(result.errors);

    const { password, ...data } = result.data;
    const changes = {
      ...changedFields(
        { name: current.name, email: current.email, role: current.role },
        { name: data.name ?? current.name, email: data.email ?? current.email, role: data.role ?? current.role },
      ),
      ...(password ? { password } : {}),
    };
    if (!hasChanges(changes)) {
      toast.info(tc("toasts.noChanges"));
      return;
    }
    await updateUser({ id: current.id, changes }).unwrap();
    toast.success(t("toasts.updated"));
    onDone();
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;
    try {
      await (user ? submitUpdate(user) : submitCreate());
    } catch (error) {
      const info = getApiError(error);
      if (info.code === "CONFLICT") {
        showErrors({ email: t("toasts.emailConflict") });
        toast.error(t("toasts.emailConflict"));
        return;
      }
      if (info.code === "VALIDATION_ERROR") showErrors(firstFieldErrors(info.fieldErrors));
      toast.error(errorMessage(error));
    }
  };

  return (
    <DialogForm id={FORM_ID} noValidate onSubmit={handleSubmit}>
      <DialogBody className="grid gap-4">
        <FormField id={fieldId("name")} label={t("form.fields.name")} required error={errors.name}>
          <Input
            {...fieldA11y(fieldId("name"), { error: errors.name })}
            aria-required
            autoComplete="name"
            value={values.name}
            onChange={(event) => setField("name", event.target.value)}
          />
        </FormField>

        <FormField id={fieldId("email")} label={t("form.fields.email")} required error={errors.email}>
          <Input
            {...fieldA11y(fieldId("email"), { error: errors.email })}
            aria-required
            type="email"
            autoComplete="off"
            value={values.email}
            onChange={(event) => setField("email", event.target.value)}
          />
        </FormField>

        <FormField
          id={fieldId("password")}
          label={t(user ? "form.fields.newPassword" : "form.fields.password")}
          required={!user}
          hint={t(user ? "form.fields.newPasswordHint" : "form.fields.passwordHint")}
          error={errors.password}
        >
          <PasswordInput
            {...fieldA11y(fieldId("password"), { error: errors.password, hint: true })}
            aria-required={!user}
            autoComplete="new-password"
            value={values.password}
            onChange={(event) => setField("password", event.target.value)}
            showLabel={t("form.fields.showPassword")}
            hideLabel={t("form.fields.hidePassword")}
          />
        </FormField>

        <FormField
          id={fieldId("role")}
          label={t("form.fields.role")}
          hint={roleLockReason ?? t(`roleDescriptions.${values.role}`)}
          error={errors.role}
        >
          <Select
            value={values.role}
            disabled={roleLockReason !== null}
            onValueChange={(value) => {
              const role = ROLES.find((item) => item === value);
              if (role) setField("role", role);
            }}
          >
            <SelectTrigger {...fieldA11y(fieldId("role"), { error: errors.role, hint: true })}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ROLES.map((role) => (
                <SelectItem key={role} value={role}>
                  {tc(`roles.${role}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FormField>
      </DialogBody>

      <DialogFooter>
        <DialogClose asChild>
          <Button type="button" variant="outline" disabled={isSubmitting}>
            {tc("actions.cancel")}
          </Button>
        </DialogClose>
        <Button type="submit" isLoading={isSubmitting}>
          {t(user ? "form.submitEdit" : "form.submitCreate")}
        </Button>
      </DialogFooter>
    </DialogForm>
  );
}
