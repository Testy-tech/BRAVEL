"use client";

import { useTransition } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { JurisdictionPicker } from "@/components/jurisdiction/jurisdiction-picker";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import type { Jurisdiction } from "@/lib/jurisdictions";
import { jurisdictionFormSchema, type JurisdictionFormInput } from "@/lib/validation/profile";
import { updateDefaultJurisdiction } from "@/server/actions/settings";

type JurisdictionFormProps = {
  jurisdictions: Jurisdiction[];
  currentJurisdictionId: string | null;
};

export function JurisdictionForm({ jurisdictions, currentJurisdictionId }: JurisdictionFormProps) {
  const [isPending, startTransition] = useTransition();
  const form = useForm<JurisdictionFormInput>({
    resolver: zodResolver(jurisdictionFormSchema),
    defaultValues: { jurisdictionId: currentJurisdictionId ?? "" },
  });

  function onSubmit(values: JurisdictionFormInput) {
    startTransition(async () => {
      const result = await updateDefaultJurisdiction(values);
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
          name="jurisdictionId"
          control={form.control}
          render={({ field, fieldState }) => (
            <JurisdictionPicker
              jurisdictions={jurisdictions}
              value={field.value || null}
              onChange={(id) => field.onChange(id ?? "")}
              error={fieldState.error?.message}
              disabled={isPending}
            />
          )}
        />
        <div>
          <Button type="submit" disabled={isPending || !form.formState.isDirty}>
            {isPending ? "Saving…" : "Save jurisdiction"}
          </Button>
        </div>
      </FieldGroup>
    </form>
  );
}
