export const siteConfig = {
  name: "LegalAI (working name)",
  description: "AI legal research, drafting and lawyer matching.",
};

/** Routes that require a signed-in user. */
export const protectedRoutes = ["/dashboard", "/settings", "/onboarding"] as const;

/** Routes only for signed-out users (signed-in users are sent to the dashboard). */
export const guestOnlyRoutes = ["/sign-in", "/sign-up"] as const;

export const routes = {
  home: "/",
  signIn: "/sign-in",
  signUp: "/sign-up",
  forgotPassword: "/forgot-password",
  updatePassword: "/update-password",
  authCallback: "/auth/callback",
  onboarding: "/onboarding",
  dashboard: "/dashboard",
  settings: "/settings",
  terms: "/terms",
  privacy: "/privacy",
} as const;
