import { routes } from "@/config/site";
import type { UserRole } from "@/lib/roles";

/** Icon keys resolve to components in the client sidebar (functions can't cross the server boundary). */
export type NavIconKey =
  | "home"
  | "ask"
  | "research"
  | "lawyers"
  | "requests"
  | "inbox"
  | "connections"
  | "profile"
  | "templates"
  | "summarise"
  | "library"
  | "search"
  | "verify"
  | "reports"
  | "settings";

export type NavItem = {
  href: string;
  label: string;
  icon: NavIconKey;
  /** Shown but not clickable until the feature ships. */
  soon?: boolean;
};

export type NavGroup = { label?: string; items: NavItem[] };

/**
 * Features that are live. Flip a flag when its phase ships (docs/launch-plan.md);
 * nav items for features that are off render as "Soon".
 */
export const features = {
  lawyerProfiles: false,
  directory: false,
  requests: false,
  messaging: false,
  research: false,
  ask: false,
  templates: false,
  summarise: false,
  reports: false,
} as const;

const home: NavItem = { href: routes.dashboard, label: "Home", icon: "home" };
const settings: NavItem = { href: routes.settings, label: "Settings", icon: "settings" };

export function getNavGroups(role: UserRole): NavGroup[] {
  if (role === "platform_admin") {
    return [
      { items: [home, { href: routes.research, label: "Research", icon: "research", soon: !features.research }] },
      {
        label: "Admin",
        items: [
          { href: routes.adminLawyers, label: "Verification", icon: "verify", soon: !features.lawyerProfiles },
          { href: routes.adminLibrary, label: "Library", icon: "library" },
          { href: routes.adminSearch, label: "Search test", icon: "search" },
          { href: routes.adminTemplates, label: "Templates", icon: "templates", soon: !features.templates },
          { href: routes.adminReports, label: "Reports", icon: "reports", soon: !features.reports },
        ],
      },
      { label: "Account", items: [settings] },
    ];
  }

  if (role === "client") {
    return [
      { items: [home, { href: routes.ask, label: "Ask a question", icon: "ask", soon: !features.ask }] },
      {
        label: "Lawyers",
        items: [
          { href: routes.lawyers, label: "Find a lawyer", icon: "lawyers", soon: !features.directory },
          { href: routes.requests, label: "My requests", icon: "requests", soon: !features.requests },
          { href: routes.connections, label: "Connections", icon: "connections", soon: !features.requests },
        ],
      },
      { label: "Account", items: [settings] },
    ];
  }

  // lawyer and firm_admin
  return [
    { items: [home, { href: routes.research, label: "Research", icon: "research", soon: !features.research }] },
    {
      label: "Practice",
      items: [
        { href: routes.inbox, label: "Inbox", icon: "inbox", soon: !features.requests },
        { href: routes.connections, label: "Clients", icon: "connections", soon: !features.requests },
        { href: routes.profile, label: "Profile", icon: "profile", soon: !features.lawyerProfiles },
      ],
    },
    {
      label: "Tools",
      items: [
        { href: routes.templates, label: "Templates", icon: "templates", soon: !features.templates },
        { href: routes.summarise, label: "Summarise", icon: "summarise", soon: !features.summarise },
      ],
    },
    { label: "Account", items: [settings] },
  ];
}

/** The cobalt action in the top-right corner of the app. */
export function getPrimaryAction(role: UserRole): { href: string; label: string; soon: boolean } {
  if (role === "client") return { href: routes.ask, label: "Ask a question", soon: !features.ask };
  return { href: routes.research, label: "New research", soon: !features.research };
}
