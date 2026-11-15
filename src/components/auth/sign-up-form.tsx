"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { BriefcaseIcon, MailCheckIcon, UserRoundIcon } from "lucide-react";
import { Controller, useForm } from "react-hook-form";

import { FormMessage } from "@/components/auth/form-message";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
  FieldTitle,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { routes } from "@/config/site";
import { signupRoles, signUpSchema, type SignUpInput, type SignupRole } from "@/lib/validation/auth";
import { signUp } from "@/server/actions/auth";

const roleOptions: {
  value: SignupRole;
  title: string;
  description: string;
  Icon: typeof UserRoundIcon;
}[] = [
  {
    value: "client",
    title: "I need legal help",
    description: "Get plain-language legal information and connect with a verified lawyer.",
    Icon: UserRoundIcon,
  },
  {
    value: "lawyer",
    title: "I'm a lawyer",
    description: "Research the law with citations, draft documents and manage your practice.",
    Icon: BriefcaseIcon,
  },
];

function parseRole(value: string | null): SignupRole | undefined {
  return signupRoles.find((role) => role === value);
}

export function SignUpForm() {
  const searchParams = useSearchParams();
  const [step, setStep] = useState<"role" | "details" | "done">("role");
  const [serverError, setServerError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const form = useForm<SignUpInput>({
    resolver: zodResolver(signUpSchema),
    defaultValues: {
      role: parseRole(searchParams.get("role")),
      fullName: "",
      email: "",
      password: "",
      confirmPassword: "",
      acceptTerms: false,
    },
  });

  async function goToDetails() {
    if (await form.trigger("role")) setStep("details");
  }

  function onSubmit(values: SignUpInput) {
    setServerError(null);
    startTransition(async () => {
      const result = await signUp(values);
      if (result.status === "error") {
        setServerError(result.message);
      } else {
        setStep("done");
      }
    });
  }

  if (step === "done") {
    return (
      <Card>
        <CardHeader className="items-center text-center">
          <MailCheckIcon className="mx-auto mb-2 size-10 text-primary" aria-hidden="true" />
          <CardTitle className="text-xl">Check your email to confirm your account</CardTitle>
          <CardDescription>
            We have sent a confirmation link to <strong>{form.getValues("email")}</strong>. Follow
            the link to finish setting up your account.
          </CardDescription>
        </CardHeader>
        <CardFooter className="justify-center">
          <Button variant="link" asChild>
            <Link href={routes.signIn}>Back to sign in</Link>
          </Button>
        </CardFooter>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Create your account</CardTitle>
        <CardDescription>
          {step === "role" ? "Step 1 of 2: How will you use the platform?" : "Step 2 of 2: Your details"}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          noValidate
          onSubmit={
            step === "role"
              ? (event) => {
                  event.preventDefault();
                  void goToDetails();
                }
              : form.handleSubmit(onSubmit)
          }
        >
          {step === "role" ? (
            <FieldGroup>
              <Controller
                name="role"
                control={form.control}
                render={({ field, fieldState }) => (
                  <FieldSet data-invalid={fieldState.invalid || undefined}>
                    <FieldLegend className="sr-only">Choose your account type</FieldLegend>
                    <RadioGroup
                      name={field.name}
                      value={field.value ?? ""}
                      onValueChange={field.onChange}
                      aria-invalid={fieldState.invalid || undefined}
                      className="gap-3"
                    >
                      {roleOptions.map(({ value, title, description, Icon }) => (
                        <FieldLabel key={value} htmlFor={`role-${value}`}>
                          <Field orientation="horizontal" className="p-4!">
                            <Icon className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
                            <FieldContent>
                              <FieldTitle className="text-base">{title}</FieldTitle>
                              <FieldDescription>{description}</FieldDescription>
                            </FieldContent>
                            <RadioGroupItem value={value} id={`role-${value}`} />
                          </Field>
                        </FieldLabel>
                      ))}
                    </RadioGroup>
                    {fieldState.invalid ? <FieldError errors={[fieldState.error]} /> : null}
                  </FieldSet>
                )}
              />
              <Button type="button" size="lg" className="w-full" onClick={goToDetails}>
                Continue
              </Button>
            </FieldGroup>
          ) : (
            <FieldGroup>
              {serverError ? <FormMessage variant="error">{serverError}</FormMessage> : null}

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

              <Controller
                name="email"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid || undefined}>
                    <FieldLabel htmlFor="email">Email</FieldLabel>
                    <Input
                      {...field}
                      id="email"
                      type="email"
                      autoComplete="email"
                      aria-invalid={fieldState.invalid || undefined}
                    />
                    {fieldState.invalid ? <FieldError errors={[fieldState.error]} /> : null}
                  </Field>
                )}
              />

              <Controller
                name="password"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid || undefined}>
                    <FieldLabel htmlFor="password">Password</FieldLabel>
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
                    <FieldLabel htmlFor="confirmPassword">Confirm password</FieldLabel>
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

              <Controller
                name="acceptTerms"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field orientation="horizontal" data-invalid={fieldState.invalid || undefined}>
                    <Checkbox
                      id="acceptTerms"
                      name={field.name}
                      checked={field.value}
                      onCheckedChange={(checked) => field.onChange(checked === true)}
                      onBlur={field.onBlur}
                      aria-invalid={fieldState.invalid || undefined}
                    />
                    <FieldContent>
                      <FieldLabel htmlFor="acceptTerms" className="font-normal">
                        <span>
                          I agree to the{" "}
                          <Link href={routes.terms} target="_blank" className="underline underline-offset-4">
                            Terms
                          </Link>{" "}
                          and{" "}
                          <Link href={routes.privacy} target="_blank" className="underline underline-offset-4">
                            Privacy Policy
                          </Link>
                        </span>
                      </FieldLabel>
                      {fieldState.invalid ? <FieldError errors={[fieldState.error]} /> : null}
                    </FieldContent>
                  </Field>
                )}
              />

              <div className="flex flex-col-reverse gap-2 sm:flex-row">
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  onClick={() => setStep("role")}
                  disabled={isPending}
                >
                  Back
                </Button>
                <Button type="submit" size="lg" className="flex-1" disabled={isPending}>
                  {isPending ? "Creating account…" : "Create account"}
                </Button>
              </div>
            </FieldGroup>
          )}
        </form>
      </CardContent>
      <CardFooter className="justify-center text-sm text-muted-foreground">
        <p>
          Already have an account?{" "}
          <Link href={routes.signIn} className="font-medium text-foreground underline underline-offset-4">
            Sign in
          </Link>
        </p>
      </CardFooter>
    </Card>
  );
}
