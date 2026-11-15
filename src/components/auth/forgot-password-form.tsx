"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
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
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { routes } from "@/config/site";
import type { ActionResult } from "@/lib/action-result";
import { forgotPasswordSchema, type ForgotPasswordInput } from "@/lib/validation/auth";
import { requestPasswordReset } from "@/server/actions/auth";

export function ForgotPasswordForm() {
  const [result, setResult] = useState<ActionResult | null>(null);
  const [isPending, startTransition] = useTransition();

  const form = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  function onSubmit(values: ForgotPasswordInput) {
    setResult(null);
    startTransition(async () => {
      setResult(await requestPasswordReset(values));
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Reset your password</CardTitle>
        <CardDescription>
          Enter the email you signed up with and we will send you a link to set a new password.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {result?.status === "success" ? (
          <FormMessage variant="success">{result.message}</FormMessage>
        ) : (
          <form noValidate onSubmit={form.handleSubmit(onSubmit)}>
            <FieldGroup>
              {result?.status === "error" ? (
                <FormMessage variant="error">{result.message}</FormMessage>
              ) : null}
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
              <Button type="submit" size="lg" className="w-full" disabled={isPending}>
                {isPending ? "Sending…" : "Send reset link"}
              </Button>
            </FieldGroup>
          </form>
        )}
      </CardContent>
      <CardFooter className="justify-center">
        <Button variant="link" asChild>
          <Link href={routes.signIn}>Back to sign in</Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
