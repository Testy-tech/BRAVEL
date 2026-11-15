"use client";

import { useState, useTransition } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";

import { FormMessage } from "@/components/auth/form-message";
import { JurisdictionPicker } from "@/components/jurisdiction/jurisdiction-picker";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import type { Jurisdiction } from "@/lib/jurisdictions";
import { jurisdictionFormSchema, type JurisdictionFormInput } from "@/lib/validation/profile";
import { completeOnboarding } from "@/server/actions/onboarding";

type OnboardingFormProps = {
  jurisdictions: Jurisdiction[];
  initialJurisdictionId: string | null;
  defaultCountryId: string | null;
};

export function OnboardingForm({
  jurisdictions,
  initialJurisdictionId,
  defaultCountryId,
}: OnboardingFormProps) {
  const [serverError, setServerError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const form = useForm<JurisdictionFormInput>({
    resolver: zodResolver(jurisdictionFormSchema),
    defaultValues: { jurisdictionId: initialJurisdictionId ?? "" },
  });

  function onSubmit(values: JurisdictionFormInput) {
    setServerError(null);
    startTransition(async () => {
      const result = await completeOnboarding(values);
      // On success the action redirects to the dashboard.
      if (result?.status === "error") setServerError(result.message);
    });
  }

  return (
    <form noValidate onSubmit={form.handleSubmit(onSubmit)}>
      <FieldGroup>
        {serverError ? <FormMessage variant="error">{serverError}</FormMessage> : null}
        <Controller
          name="jurisdictionId"
          control={form.control}
          render={({ field, fieldState }) => (
            <JurisdictionPicker
              jurisdictions={jurisdictions}
              value={field.value || null}
              onChange={(id) => field.onChange(id ?? "")}
              defaultCountryId={defaultCountryId}
              error={fieldState.error?.message}
              disabled={isPending}
            />
          )}
        />
        <Button type="submit" size="lg" className="w-full" disabled={isPending}>
          {isPending ? "Saving…" : "Continue"}
        </Button>
      </FieldGroup>
    </form>
  );
}
