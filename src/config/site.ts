export const siteConfig = {
  name: "LegalAI (working name)",
  description: "AI legal research, drafting and lawyer matching.",
};

/**
 * Public routes: open to everyone, including signed-in users who have not finished onboarding.
 * EVERY other route is protected by default (signed in + onboarding completed), so new
 * logged-in pages are covered automatically. Add a route here only if it must be public.
 * Each entry also matches its sub-paths ("/auth" covers "/auth/callback"); "/" matches only itself.
 */
export const publicRoutes = [
  "/",
  "/terms",
  "/privacy",
  "/sign-in",
  "/sign-up",
  "/forgot-password",
  "/update-password",
  "/auth",
] as const;

/** Routes only for signed-out users (signed-in users are sent to the dashboard). */
export const guestOnlyRoutes = ["/sign-in", "/sign-up"] as const;

/** Platform-admin-only routes. Everyone else gets a 404, so the pages are not revealed. */
export const adminRoutes = ["/admin"] as const;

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
  adminLibrary: "/admin/library",
  adminSearch: "/admin/search",
} as const;
