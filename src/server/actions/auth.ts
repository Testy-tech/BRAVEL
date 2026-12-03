"use server";

import type { AuthError } from "@supabase/supabase-js";
import { redirect } from "next/navigation";

import { routes } from "@/config/site";
import { actionError, actionSuccess, type ActionResult } from "@/lib/action-result";
import { takeRateLimit } from "@/lib/rate-limit";
import { getSafeRedirectPath } from "@/lib/redirect";
import { getSiteUrl } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import {
  forgotPasswordSchema,
  signInSchema,
  signUpSchema,
  updatePasswordSchema,
  type ForgotPasswordInput,
  type SignInInput,
  type SignUpInput,
  type UpdatePasswordInput,
} from "@/lib/validation/auth";

const GENERIC_ERROR = "Something went wrong. Please try again.";

function friendlyAuthError(error: AuthError): string {
  if (
    error.status === 429 ||
    error.code === "over_request_rate_limit" ||
    error.code === "over_email_send_rate_limit"
  ) {
    return "Too many attempts. Please wait a few minutes and try again.";
  }
  switch (error.code) {
    case "invalid_credentials":
      return "The email or password is incorrect.";
    case "email_not_confirmed":
      return "Please confirm your email address first. Check your inbox for the confirmation link.";
    case "weak_password":
      return "Please choose a stronger password.";
    case "same_password":
      return "Your new password must be different from your current one.";
    case "user_already_exists":
    case "email_exists":
      return "An account with this email already exists. Try signing in instead.";
    case "signup_disabled":
      return "New sign-ups are currently disabled.";
    default:
      return GENERIC_ERROR;
  }
}

export async function signUp(input: SignUpInput): Promise<ActionResult> {
  const parsed = signUpSchema.safeParse(input);
  if (!parsed.success) return actionError("Please check the form and try again.");

  if (!(await takeRateLimit("signup", parsed.data.email, 5, 3600))) return actionError("Too many attempts. Please try again later.");
  const { email, password, fullName, role } = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName, role },
      emailRedirectTo: `${getSiteUrl()}${routes.authCallback}`,
    },
  });

  if (error) return actionError(friendlyAuthError(error));
  return actionSuccess("Check your email to confirm your account.");
}

export async function signIn(input: SignInInput): Promise<ActionResult> {
  const parsed = signInSchema.safeParse(input);
  if (!parsed.success) return actionError("Enter your email and password.");
  if (!(await takeRateLimit("signin", parsed.data.email, 10, 900))) return actionError("Too many attempts. Please wait fifteen minutes and try again.");

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) return actionError(friendlyAuthError(error));
  redirect(getSafeRedirectPath(parsed.data.next) ?? routes.dashboard);
}

export async function requestPasswordReset(input: ForgotPasswordInput): Promise<ActionResult> {
  const parsed = forgotPasswordSchema.safeParse(input);
  if (!parsed.success) return actionError("Enter a valid email address.");
  if (!(await takeRateLimit("password-reset", parsed.data.email, 3, 3600))) return actionError("Too many attempts. Please try again later.");

  const supabase = await createClient();
  const next = encodeURIComponent(routes.updatePassword);
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${getSiteUrl()}${routes.authCallback}?next=${next}`,
  });

  // Only surface rate limits; never reveal whether an account exists.
  if (error && error.status === 429) return actionError(friendlyAuthError(error));
  return actionSuccess(
    "If an account exists for that email, we have sent a link to reset your password.",
  );
}

export async function updatePassword(input: UpdatePasswordInput): Promise<ActionResult> {
  const parsed = updatePasswordSchema.safeParse(input);
  if (!parsed.success) return actionError("Please check the form and try again.");

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return actionError("Your reset link has expired. Please request a new one.");
  }

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return actionError(friendlyAuthError(error));
  return actionSuccess("Your password has been updated.");
}

export async function signOut(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect(routes.home);
}
