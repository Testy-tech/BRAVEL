"use client";

import { useTransition } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { ChoiceChips } from "@/components/app/choice-chips";
import { Section } from "@/components/app/section";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { commonLanguages } from "@/lib/lawyer";
import type { LawyerProfileInput } from "@/lib/validation/lawyer";
import { saveLawyerProfile } from "@/server/actions/lawyer-profile";

type FormValues = {
  headline: string;
  bio: string;
  yearOfCall: string;
  languages: string[];
  firmName: string;
  officeCity: string;
  consultationNote: string;
  acceptingClients: boolean;
  phone: string;
  contactEmail: string;
  enrolmentNumber: string;
  nbaBranch: string;
  jurisdictionIds: string[];
  practiceAreaIds: string[];
};

type Props = {
  initial: FormValues;
  jurisdictionOptions: { value: string; label: string }[];
  practiceAreaOptions: { value: string; label: string }[];
  /** Rendered between sections [02] and [03] (photo uploader lives outside the form). */
  photo: React.ReactNode;
  documents: React.ReactNode;
};

/** The lawyer's profile, in numbered sections. Saves everything at once. */
export function LawyerProfileForm({ initial, jurisdictionOptions, practiceAreaOptions, photo, documents }: Props) {
  const [isPending, startTransition] = useTransition();
  const form = useForm<FormValues>({ defaultValues: initial });
  const { register } = form;

  function onSubmit(values: FormValues) {
    startTransition(async () => {
      const result = await saveLawyerProfile(values satisfies LawyerProfileInput);
      if (result.status === "error") toast.error(result.message);
      else {
        form.reset(values);
        toast.success(result.message);
      }
    });
  }

  const headlineLength = useWatch({ control: form.control, name: "headline" }).length;
  const bioLength = useWatch({ control: form.control, name: "bio" }).length;

  return (
    <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-14">
      <Section index={1} label="About you" title="How clients see you" description="Shown on your public profile once you're verified.">
        <div className="grid gap-10 lg:grid-cols-[1fr_20rem]">
          <FieldGroup className="max-w-xl">
            <Field>
              <FieldLabel htmlFor="headline">Headline</FieldLabel>
              <Input id="headline" maxLength={140} placeholder="Tenancy and property lawyer, Lagos" {...register("headline")} />
              <FieldDescription>{headlineLength}/140. One line about what you do.</FieldDescription>
            </Field>
            <Field>
              <FieldLabel htmlFor="bio">About</FieldLabel>
              <Textarea id="bio" rows={6} maxLength={2000} placeholder="Your experience, the matters you take on, how you work with clients." {...register("bio")} />
              <FieldDescription>{bioLength}/2000</FieldDescription>
            </Field>
            <Field>
              <FieldLabel id="languages-label">Languages</FieldLabel>
              <Controller
                name="languages"
                control={form.control}
                render={({ field }) => (
                  <ChoiceChips legend="Languages" size="sm" max={10} options={commonLanguages.map((l) => ({ value: l, label: l }))} value={field.value} onChange={field.onChange} />
                )}
              />
            </Field>
          </FieldGroup>
          <div className="flex flex-col gap-3">
            <p className="font-mono text-[0.6875rem] tracking-[0.1em] text-ink/75 uppercase">Photo</p>
            {photo}
          </div>
        </div>
      </Section>

      <Section index={2} label="Practice" title="What and where you practise" description="Clients are matched on these.">
        <FieldGroup>
          <Field>
            <FieldLabel>Practice areas</FieldLabel>
            <Controller
              name="practiceAreaIds"
              control={form.control}
              render={({ field }) => <ChoiceChips legend="Practice areas" max={10} options={practiceAreaOptions} value={field.value} onChange={field.onChange} />}
            />
          </Field>
          <Field>
            <FieldLabel>Where you practise</FieldLabel>
            <Controller
              name="jurisdictionIds"
              control={form.control}
              render={({ field }) => <ChoiceChips legend="Jurisdictions" size="sm" options={jurisdictionOptions} value={field.value} onChange={field.onChange} />}
            />
            <FieldDescription>Choosing a whole country covers all of its states.</FieldDescription>
          </Field>
          <div className="grid max-w-3xl gap-5 sm:grid-cols-3">
            <Field>
              <FieldLabel htmlFor="yearOfCall">Year of call</FieldLabel>
              <Input id="yearOfCall" inputMode="numeric" maxLength={4} placeholder="2015" {...register("yearOfCall")} />
            </Field>
            <Field>
              <FieldLabel htmlFor="firmName">Firm or chambers</FieldLabel>
              <Input id="firmName" maxLength={200} {...register("firmName")} />
            </Field>
            <Field>
              <FieldLabel htmlFor="officeCity">City</FieldLabel>
              <Input id="officeCity" maxLength={120} placeholder="Ikeja" {...register("officeCity")} />
            </Field>
          </div>
          <Field className="max-w-xl">
            <FieldLabel htmlFor="consultationNote">Consultations</FieldLabel>
            <Input id="consultationNote" maxLength={300} placeholder="First 30-minute call free; fees agreed in writing." {...register("consultationNote")} />
          </Field>
          <Controller
            name="acceptingClients"
            control={form.control}
            render={({ field }) => (
              <Field orientation="horizontal" className="max-w-xl items-center">
                <Switch id="acceptingClients" checked={field.value} onCheckedChange={field.onChange} />
                <FieldLabel htmlFor="acceptingClients" className="font-normal">
                  I&apos;m accepting new clients
                </FieldLabel>
              </Field>
            )}
          />
        </FieldGroup>
      </Section>

      <Section index={3} label="Contact" title="Private contact details" description="Only shared with clients you connect with.">
        <div className="grid max-w-3xl gap-5 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="phone">Phone</FieldLabel>
            <Input id="phone" type="tel" autoComplete="tel" placeholder="+234 …" {...register("phone")} />
          </Field>
          <Field>
            <FieldLabel htmlFor="contactEmail">Work email</FieldLabel>
            <Input id="contactEmail" type="email" autoComplete="email" {...register("contactEmail")} />
          </Field>
        </div>
      </Section>

      <Section index={4} label="Verification" title="Prove you're enrolled" description="An admin checks these by hand. Documents are private to you and our reviewers.">
        <div className="flex flex-col gap-8">
          <div className="grid max-w-3xl gap-5 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="enrolmentNumber">Supreme Court enrolment number</FieldLabel>
              <Input id="enrolmentNumber" maxLength={40} placeholder="SCN012345" {...register("enrolmentNumber")} />
              <FieldDescription>Changing this after approval sends your profile back to review.</FieldDescription>
            </Field>
            <Field>
              <FieldLabel htmlFor="nbaBranch">NBA branch</FieldLabel>
              <Input id="nbaBranch" maxLength={120} placeholder="Ikeja" {...register("nbaBranch")} />
            </Field>
          </div>
          {documents}
        </div>
      </Section>

      <div className="sticky bottom-0 z-10 -mx-4 flex items-center justify-between gap-3 border-t border-ink/10 bg-paper/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10">
        <p className="font-mono text-[0.6875rem] tracking-[0.08em] text-ink/55 uppercase">{form.formState.isDirty ? "Unsaved changes" : "All changes saved"}</p>
        <Button type="submit" size="lg" disabled={isPending || !form.formState.isDirty}>
          {isPending ? "Saving…" : "Save profile"}
        </Button>
      </div>
    </form>
  );
}
