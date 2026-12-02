export const siteConfig = {
  name: "Ofin",
  /** Short line used after the name in titles and social cards. */
  tagline: "Legal answers you can check, and verified lawyers",
  description:
    "Plain-language legal information and AI legal research grounded in real statutes and judgments, plus verified lawyers in your jurisdiction. Starting with Lagos State, Nigeria.",
  keywords: [
    "Nigerian law",
    "Lagos State law",
    "find a lawyer in Lagos",
    "verified lawyers Nigeria",
    "legal research Nigeria",
    "tenancy law Lagos",
    "AI legal research",
    "plain-language legal information",
    "statutes and judgments",
    "legal drafting templates",
  ],
  locale: "en_GB",
  themeColor: "#f6f5f1",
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
  // Landing prompt hand-off: decides between sign-up and Ask/Research itself.
  "/start",
  // Called by the scheduler, not by users; the route checks CRON_SECRET itself.
  "/api/cron",
] as const;

/** Routes only for signed-out users (signed-in users are sent to the dashboard). */
export const guestOnlyRoutes = ["/sign-in", "/sign-up"] as const;

/** Platform-admin-only routes. Everyone else gets a 404, so the pages are not revealed. */
export const adminRoutes = ["/admin"] as const;

type Role = "client" | "lawyer" | "firm_admin" | "platform_admin";

/** Role-only routes. Other roles get a real 404 from the proxy (same pattern as /admin). */
export const roleRoutes: { prefix: string; roles: readonly Role[] }[] = [
  { prefix: "/profile", roles: ["lawyer", "firm_admin"] },
  { prefix: "/inbox", roles: ["lawyer", "firm_admin"] },
  { prefix: "/research", roles: ["lawyer", "firm_admin", "platform_admin"] },
  { prefix: "/templates", roles: ["lawyer", "firm_admin", "platform_admin"] },
  { prefix: "/tools", roles: ["lawyer", "firm_admin", "platform_admin"] },
  { prefix: "/requests", roles: ["client"] },
  { prefix: "/connections", roles: ["client", "lawyer", "firm_admin"] },
  { prefix: "/ask", roles: ["client"] },
];

export const routes = {
  home: "/",
  signIn: "/sign-in",
  signUp: "/sign-up",
  forgotPassword: "/forgot-password",
  updatePassword: "/update-password",
  authCallback: "/auth/callback",
  onboarding: "/onboarding",
  start: "/start",
  dashboard: "/dashboard",
  settings: "/settings",
  terms: "/terms",
  privacy: "/privacy",
  adminLibrary: "/admin/library",
  adminSearch: "/admin/search",
  adminLawyers: "/admin/lawyers",
  adminTemplates: "/admin/templates",
  adminReports: "/admin/reports",
  profile: "/profile",
  lawyers: "/lawyers",
  requests: "/requests",
  newRequest: "/requests/new",
  inbox: "/inbox",
  connections: "/connections",
  research: "/research",
  library: "/library",
  ask: "/ask",
  templates: "/templates",
  summarise: "/tools/summarise",
} as const;
