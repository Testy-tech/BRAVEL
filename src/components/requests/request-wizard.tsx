"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { Notice } from "@/components/app/notice";
import { ConsentBox } from "@/components/requests/consent-box";
import { ShortlistPicker } from "@/components/requests/shortlist-picker";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { routes } from "@/config/site";
import { consentWording } from "@/lib/consent";
import { urgencyMeta } from "@/lib/requests";
import { cn } from "@/lib/utils";
import { requestDetailsSchema, requestLimits, urgencies, type RequestDetails, type RequestDetailsInput } from "@/lib/validation/requests";
import { previewShortlist, shareChatWithRequest, submitRequest } from "@/server/actions/requests";
import type { DirectoryLawyer } from "@/server/queries/directory";

type Option = { value: string; label: string };
type Props = {
  jurisdictionGroups: { label: string; options: Option[] }[];
  practiceAreas: Option[];
  defaults: { jurisdictionId: string; practiceAreaId: string };
  /** A lawyer chosen from their profile; preselected if they match. */
  preselect: { id: string; name: string } | null;
  /** The client's Ask conversation this request came from; sharing it needs its own consent. */
  sourceChatId?: string | null;
};

const steps = ["Describe", "Choose", "Consent"] as const;

/** Describe the matter → pick up to three lawyers → consent and send. Nothing is stored until the last step. */
export function RequestWizard({ jurisdictionGroups, practiceAreas, defaults, preselect, sourceChatId = null }: Props) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [details, setDetails] = useState<RequestDetails | null>(null);
  const [shortlist, setShortlist] = useState<DirectoryLawyer[]>([]);
  const [chosen, setChosen] = useState<string[]>([]);
  const [consent, setConsent] = useState(false);
  const [shareChat, setShareChat] = useState(false);
  const [isPending, startTransition] = useTransition();
  const headingRef = useRef<HTMLHeadingElement>(null);

  const form = useForm<RequestDetailsInput, unknown, RequestDetails>({
    resolver: zodResolver(requestDetailsSchema),
    defaultValues: { jurisdictionId: defaults.jurisdictionId, practiceAreaId: defaults.practiceAreaId, summary: "", urgency: "normal", budgetRange: "" },
  });
  const summaryLength = useWatch({ control: form.control, name: "summary" })?.length ?? 0;

  function go(next: number) {
    setStep(next);
    requestAnimationFrame(() => headingRef.current?.focus());
  }

  function onDescribe(values: RequestDetails) {
    startTransition(async () => {
      const result = await previewShortlist(values);
      if (result.status === "error") return void toast.error(result.message);
      setDetails(values);
      setShortlist(result.lawyers);
      const keep = chosen.filter((id) => result.lawyers.some((l) => l.id === id));
      if (preselect && keep.length === 0 && result.lawyers.some((l) => l.id === preselect.id)) keep.push(preselect.id);
      setChosen(keep);
      go(1);
    });
  }

  function onSend() {
    if (!details) return;
    startTransition(async () => {
      const result = await submitRequest({ details, lawyerIds: chosen, consent, consentVersion: consentWording.summary.version });
      if (result.status === "error") return void toast.error(result.message);
      if (sourceChatId && shareChat) {
        const shared = await shareChatWithRequest(result.requestId, sourceChatId);
        if (shared.status === "error") toast.error(shared.message);
      }
      toast.success("Request sent.");
      router.push(`${routes.requests}/${result.requestId}`);
    });
  }

  const preselectMissing = step === 1 && preselect && !shortlist.some((l) => l.id === preselect.id);
  const chosenLawyers = shortlist.filter((l) => chosen.includes(l.id));

  return (
    <div className="flex flex-col gap-10">
      <ol className="grid grid-cols-3 gap-px border border-ink/10 bg-ink/10" aria-label="Steps">
        {steps.map((label, i) => (
          <li
            key={label}
            aria-current={i === step ? "step" : undefined}
            className={cn("flex items-center gap-3 px-4 py-3 font-mono text-[0.6875rem] tracking-[0.1em] uppercase transition-colors duration-300", i === step ? "bg-ink text-paper" : i < step ? "bg-lime text-ink" : "bg-paper text-ink/45")}
          >
            <span>[{String(i + 1).padStart(2, "0")}]</span>
            <span className="truncate">{label}</span>
          </li>
        ))}
      </ol>

      <h2 ref={headingRef} tabIndex={-1} className="text-[clamp(1.5rem,2.4vw,2rem)] leading-none tracking-[-0.04em] text-ink outline-none">
        {step === 0 ? "What do you need help with?" : step === 1 ? "Choose up to three lawyers" : "Check and send"}
      </h2>

      {step === 0 && sourceChatId ? (
        <p className="max-w-3xl border border-ink/10 bg-lilac/40 px-4 py-3 text-sm text-ink/80">
          You came here from Ask. At the last step you can choose whether to share that conversation with the lawyers you pick. It is
          not shared unless you tick the box.
        </p>
      ) : null}

      {step === 0 ? (
        <form noValidate onSubmit={(e) => void form.handleSubmit(onDescribe)(e)} className="flex flex-col gap-8">
          <FieldGroup className="max-w-3xl">
            <div className="grid gap-5 sm:grid-cols-2">
              <Controller
                name="practiceAreaId"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid || undefined}>
                    <FieldLabel htmlFor="practiceAreaId">Practice area</FieldLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="practiceAreaId" className="w-full" aria-invalid={fieldState.invalid || undefined}>
                        <SelectValue placeholder="Choose one" />
                      </SelectTrigger>
                      <SelectContent>
                        {practiceAreas.map((o) => (
                          <SelectItem key={o.value} value={o.value}>
                            {o.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {fieldState.invalid ? <FieldError errors={[fieldState.error]} /> : null}
                  </Field>
                )}
              />
              <Controller
                name="jurisdictionId"
                control={form.control}
                render={({ field }) => (
                  <Field>
                    <FieldLabel htmlFor="jurisdictionId">Where</FieldLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="jurisdictionId" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {jurisdictionGroups.map((g) => (
                          <SelectGroup key={g.label}>
                            <SelectLabel>{g.label}</SelectLabel>
                            {g.options.map((o) => (
                              <SelectItem key={o.value} value={o.value}>
                                {o.label}
                              </SelectItem>
                            ))}
                          </SelectGroup>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                )}
              />
            </div>

            <Controller
              name="urgency"
              control={form.control}
              render={({ field }) => (
                <fieldset className="flex flex-col gap-3">
                  <legend className="mb-3 font-mono text-[0.6875rem] tracking-[0.1em] text-ink/75 uppercase">How soon?</legend>
                  <div className="grid gap-px border border-ink/10 bg-ink/10 sm:grid-cols-3">
                    {urgencies.map((u) => (
                      <label
                        key={u}
                        className={cn(
                          "flex cursor-pointer flex-col gap-1 p-4 transition-colors duration-300 has-[:focus-visible]:outline-2 has-[:focus-visible]:-outline-offset-2 has-[:focus-visible]:outline-cobalt",
                          field.value === u ? "bg-ink text-paper" : "bg-paper hover:bg-white",
                        )}
                      >
                        <input type="radio" className="sr-only" name="urgency" value={u} checked={field.value === u} onChange={() => field.onChange(u)} />
                        <span className="text-[0.9375rem]">{urgencyMeta[u].label}</span>
                        <span className={cn("text-xs", field.value === u ? "text-paper/65" : "text-ink/55")}>{urgencyMeta[u].hint}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              )}
            />

            <Controller
              name="summary"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid || undefined}>
                  <FieldLabel htmlFor="summary">Your matter, in your own words</FieldLabel>
                  <Notice tone="warning" title="Don't include names, phone numbers or addresses yet." className="p-4 [&_p]:text-sm">
                    Lawyers see this summary before you agree to share who you are.
                  </Notice>
                  <Textarea
                    {...field}
                    id="summary"
                    rows={7}
                    maxLength={requestLimits.summaryMax}
                    placeholder="What happened, what you want to achieve, and any dates or deadlines."
                    aria-invalid={fieldState.invalid || undefined}
                    aria-describedby="summary-count"
                  />
                  <FieldDescription id="summary-count" aria-live="polite">
                    {summaryLength}/{requestLimits.summaryMax}
                    {summaryLength < requestLimits.summaryMin ? ` · at least ${requestLimits.summaryMin}` : ""}
                  </FieldDescription>
                  {fieldState.invalid ? <FieldError errors={[fieldState.error]} /> : null}
                </Field>
              )}
            />

            <Controller
              name="budgetRange"
              control={form.control}
              render={({ field }) => (
                <Field className="max-w-md">
                  <FieldLabel htmlFor="budgetRange">Budget (optional)</FieldLabel>
                  <Input {...field} id="budgetRange" maxLength={requestLimits.budgetMax} placeholder="e.g. ₦100,000–₦250,000" />
                </Field>
              )}
            />
          </FieldGroup>
          <div className="flex justify-end border-t border-ink/10 pt-6">
            <Button type="submit" size="lg" disabled={isPending}>
              {isPending ? "Finding lawyers…" : "Find lawyers"}
            </Button>
          </div>
        </form>
      ) : null}

      {step === 1 ? (
        <div className="flex flex-col gap-6">
          {preselectMissing ? (
            <Notice tone="info" title={`${preselect.name} doesn't cover this matter.`}>
              They don&apos;t list this practice area or place. Here are verified lawyers who do.
            </Notice>
          ) : null}
          {shortlist.length > 0 ? (
            <>
              <p className="font-mono text-[0.6875rem] tracking-[0.1em] text-ink/60 uppercase" aria-live="polite">
                {chosen.length}/{requestLimits.maxLawyers} chosen
              </p>
              <ShortlistPicker lawyers={shortlist} value={chosen} onChange={setChosen} max={requestLimits.maxLawyers} />
            </>
          ) : (
            <Notice tone="info" title="No verified lawyer covers this yet.">
              Try the whole country, or a related practice area. New lawyers are verified every week.
            </Notice>
          )}
          <div className="flex justify-between gap-3 border-t border-ink/10 pt-6">
            <Button type="button" variant="outline" size="lg" onClick={() => go(0)}>
              Back
            </Button>
            <Button type="button" size="lg" disabled={chosen.length === 0} onClick={() => go(2)}>
              Continue
            </Button>
          </div>
        </div>
      ) : null}

      {step === 2 && details ? (
        <div className="grid gap-8 lg:grid-cols-[1fr_24rem]">
          <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-3 border border-ink/10 bg-paper p-5">
              <p className="font-mono text-[0.625rem] tracking-[0.1em] text-ink/55 uppercase">What the lawyers will see</p>
              <p className="text-sm leading-relaxed whitespace-pre-line text-ink/85">{details.summary}</p>
              <p className="font-mono text-[0.625rem] tracking-[0.08em] text-ink/55 uppercase">
                {practiceAreas.find((a) => a.value === details.practiceAreaId)?.label} · {urgencyMeta[details.urgency].label}
                {details.budgetRange ? ` · ${details.budgetRange}` : ""}
              </p>
            </div>
            <div className="flex flex-col gap-3">
              <p className="font-mono text-[0.625rem] tracking-[0.1em] text-ink/55 uppercase">Sending to</p>
              <ul className="flex flex-wrap gap-2">
                {chosenLawyers.map((l) => (
                  <li key={l.id} className="bg-lime px-3 py-2 text-sm text-ink">
                    {l.name}
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="flex flex-col gap-4">
            <ConsentBox
              id="consent-summary"
              title={consentWording.summary.title}
              text={consentWording.summary.text}
              checkbox={consentWording.summary.checkbox}
              version={consentWording.summary.version}
              checked={consent}
              onCheckedChange={setConsent}
            />
            {sourceChatId ? (
              <ConsentBox
                id="consent-chat"
                title={consentWording.chatHistory.title}
                text={consentWording.chatHistory.text}
                checkbox={consentWording.chatHistory.checkbox}
                version={consentWording.chatHistory.version}
                checked={shareChat}
                onCheckedChange={setShareChat}
                className="border-ink/20"
              />
            ) : null}
            <div className="flex justify-between gap-3">
              <Button type="button" variant="outline" size="lg" onClick={() => go(1)}>
                Back
              </Button>
              <Button type="button" size="lg" disabled={!consent || isPending} onClick={onSend}>
                {isPending ? "Sending…" : `Send to ${chosen.length} ${chosen.length === 1 ? "lawyer" : "lawyers"}`}
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
