"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";

import { FormMessage } from "@/components/auth/form-message";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { routes } from "@/config/site";
import { signInSchema, type SignInInput } from "@/lib/validation/auth";
import { signIn } from "@/server/actions/auth";

const callbackErrors: Record<string, string> = {
  link: "That link is invalid or has expired. Please sign in, or request a new link.",
};

export function SignInForm() {
  const searchParams = useSearchParams();
  const next = searchParams.get("next") ?? undefined;
  const callbackError = callbackErrors[searchParams.get("error") ?? ""] ?? null;

  const [serverError, setServerError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const form = useForm<SignInInput>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: "", password: "", next },
  });

  function onSubmit(values: SignInInput) {
    setServerError(null);
    startTransition(async () => {
      const result = await signIn({ ...values, next });
      // On success the action redirects, so a result only comes back on error.
      if (result?.status === "error") setServerError(result.message);
    });
  }

  const message = serverError ?? callbackError;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Welcome back</CardTitle>
        <CardDescription>Sign in to continue</CardDescription>
        <p className="mt-3 text-sm text-ink/80">
          Don&apos;t have an account?{" "}
          <Link href={routes.signUp} className="font-medium text-ink underline underline-offset-4 hover:text-cobalt">
            Sign up
          </Link>
        </p>
      </CardHeader>
      <CardContent>
        <form method="post" noValidate onSubmit={form.handleSubmit(onSubmit)}>
          <FieldGroup>
            {message ? <FormMessage variant="error">{message}</FormMessage> : null}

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
                  <div className="flex items-center justify-between gap-2">
                    <FieldLabel htmlFor="password">Password</FieldLabel>
                    <Link
                      href={routes.forgotPassword}
                      className="text-xs text-ink/65 underline-offset-4 hover:text-ink hover:underline"
                    >
                      Forgot password?
                    </Link>
                  </div>
                  <Input
                    {...field}
                    id="password"
                    type="password"
                    autoComplete="current-password"
                    aria-invalid={fieldState.invalid || undefined}
                  />
                  {fieldState.invalid ? <FieldError errors={[fieldState.error]} /> : null}
                </Field>
              )}
            />

            <Button type="submit" size="lg" className="w-full" disabled={isPending}>
              {isPending ? "Signing in…" : "Sign in"}
            </Button>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}
