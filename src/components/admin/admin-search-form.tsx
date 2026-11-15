"use client";

import { usePathname, useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";

import { JurisdictionPicker } from "@/components/jurisdiction/jurisdiction-picker";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Jurisdiction } from "@/lib/jurisdictions";
import { docTypeLabels, legalDocTypes } from "@/lib/legal";

const ALL = "all";

const searchFormSchema = z.object({
  query: z.string().trim().min(2, "Enter at least 2 characters.").max(1000, "Use 1,000 characters or fewer."),
  jurisdictionId: z.uuid("Choose a jurisdiction."),
  docType: z.enum([ALL, ...legalDocTypes]),
});
type SearchFormValues = z.infer<typeof searchFormSchema>;

type AdminSearchFormProps = {
  jurisdictions: Jurisdiction[];
  initial: { query: string; jurisdictionId: string | null; docType: string | null };
};

export function AdminSearchForm({ jurisdictions, initial }: AdminSearchFormProps) {
  const router = useRouter();
  const pathname = usePathname();
  const form = useForm<SearchFormValues>({
    resolver: zodResolver(searchFormSchema),
    defaultValues: {
      query: initial.query,
      jurisdictionId: initial.jurisdictionId ?? "",
      docType: legalDocTypes.find((t) => t === initial.docType) ?? ALL,
    },
  });

  function onSubmit(values: SearchFormValues) {
    const params = new URLSearchParams({ q: values.query, jurisdiction: values.jurisdictionId });
    if (values.docType !== ALL) params.set("type", values.docType);
    router.push(`${pathname}?${params.toString()}`);
  }

  return (
    <form noValidate onSubmit={form.handleSubmit(onSubmit)} role="search">
      <FieldGroup>
        <Controller
          name="query"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid || undefined}>
              <FieldLabel htmlFor="search-query">Query</FieldLabel>
              <Input
                {...field}
                id="search-query"
                type="search"
                placeholder='e.g. notice to quit a monthly tenancy, or "Section 13"'
                aria-invalid={fieldState.invalid || undefined}
              />
              {fieldState.invalid ? <FieldError errors={[fieldState.error]} /> : null}
            </Field>
          )}
        />
        <Controller
          name="jurisdictionId"
          control={form.control}
          render={({ field, fieldState }) => (
            <JurisdictionPicker
              jurisdictions={jurisdictions}
              value={field.value || null}
              onChange={(id) => field.onChange(id ?? "")}
              error={fieldState.error?.message}
            />
          )}
        />
        <Controller
          name="docType"
          control={form.control}
          render={({ field }) => (
            <Field>
              <FieldLabel htmlFor="search-type">Document type</FieldLabel>
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="search-type" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>All types</SelectItem>
                  {legalDocTypes.map((type) => (
                    <SelectItem key={type} value={type}>
                      {docTypeLabels[type]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          )}
        />
        <div>
          <Button type="submit">Search</Button>
        </div>
      </FieldGroup>
    </form>
  );
}
