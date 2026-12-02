"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { FormMessage } from "@/components/auth/form-message";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { routes } from "@/config/site";
import { updatePasswordSchema, type UpdatePasswordInput } from "@/lib/validation/auth";
import { updatePassword } from "@/server/actions/auth";

export function UpdatePasswordForm() {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const form = useForm<UpdatePasswordInput>({
    resolver: zodResolver(updatePasswordSchema),
    defaultValues: { password: "", confirmPassword: "" },
  });

  function onSubmit(values: UpdatePasswordInput) {
    setServerError(null);
    startTransition(async () => {
      const result = await updatePassword(values);
      if (result.status === "error") {
        setServerError(result.message);
        return;
      }
      toast.success(result.message);
      router.push(routes.dashboard);
    });
  }

  return (
    <form method="post" noValidate onSubmit={form.handleSubmit(onSubmit)}>
      <FieldGroup>
        {serverError ? <FormMessage variant="error">{serverError}</FormMessage> : null}
        <Controller
          name="password"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid || undefined}>
              <FieldLabel htmlFor="password">New password</FieldLabel>
              <Input
                {...field}
                id="password"
                type="password"
                autoComplete="new-password"
                aria-describedby="password-hint"
                aria-invalid={fieldState.invalid || undefined}
              />
              <FieldDescription id="password-hint">At least 8 characters.</FieldDescription>
              {fieldState.invalid ? <FieldError errors={[fieldState.error]} /> : null}
            </Field>
          )}
        />
        <Controller
          name="confirmPassword"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid || undefined}>
              <FieldLabel htmlFor="confirmPassword">Confirm new password</FieldLabel>
              <Input
                {...field}
                id="confirmPassword"
                type="password"
                autoComplete="new-password"
                aria-invalid={fieldState.invalid || undefined}
              />
              {fieldState.invalid ? <FieldError errors={[fieldState.error]} /> : null}
            </Field>
          )}
        />
        <Button type="submit" size="lg" className="w-full" disabled={isPending}>
          {isPending ? "Saving…" : "Save new password"}
        </Button>
      </FieldGroup>
    </form>
  );
}
