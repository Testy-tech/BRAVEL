"use client";

import { useTransition } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { profileFormSchema, type ProfileFormInput } from "@/lib/validation/profile";
import { updateProfile } from "@/server/actions/settings";

type ProfileFormProps = {
  fullName: string;
  email: string;
  roleLabel: string;
};

export function ProfileForm({ fullName, email, roleLabel }: ProfileFormProps) {
  const [isPending, startTransition] = useTransition();
  const form = useForm<ProfileFormInput>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: { fullName },
  });

  function onSubmit(values: ProfileFormInput) {
    startTransition(async () => {
      const result = await updateProfile(values);
      if (result.status === "error") {
        toast.error(result.message);
        return;
      }
      form.reset(values);
      toast.success(result.message);
    });
  }

  return (
    <form noValidate onSubmit={form.handleSubmit(onSubmit)}>
      <FieldGroup>
        <Controller
          name="fullName"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid || undefined}>
              <FieldLabel htmlFor="fullName">Full name</FieldLabel>
              <Input
                {...field}
                id="fullName"
                autoComplete="name"
                aria-invalid={fieldState.invalid || undefined}
              />
              {fieldState.invalid ? <FieldError errors={[fieldState.error]} /> : null}
            </Field>
          )}
        />
        <Field>
          <FieldLabel htmlFor="email">Email</FieldLabel>
          <Input id="email" type="email" value={email} readOnly aria-readonly="true" className="bg-muted" />
        </Field>
        <Field>
          <FieldLabel htmlFor="role">Account type</FieldLabel>
          <Input
            id="role"
            value={roleLabel}
            readOnly
            aria-readonly="true"
            aria-describedby="role-hint"
            className="bg-muted"
          />
          <FieldDescription id="role-hint">Your account type cannot be changed here.</FieldDescription>
        </Field>
        <div>
          <Button type="submit" disabled={isPending || !form.formState.isDirty}>
            {isPending ? "Saving…" : "Save profile"}
          </Button>
        </div>
      </FieldGroup>
    </form>
  );
}
