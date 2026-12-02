import type { NotificationFeedProps } from "@/components/app/shell/notification-bell";
import type { NavGroup } from "@/config/nav";

export type ShellUser = {
  name: string;
  email: string;
  roleLabel: string;
  initials: string;
};

/** The block above the user row, like a "current plan" card: status, a meter and one lime action. */
export type ShellSummary = {
  title: string;
  tag?: { label: string; tone: "lime" | "sun" | "blush" | "paper" };
  text: string;
  meter?: { used: number; total: number; label: string };
  cta: { href: string; label: string; soon?: boolean };
};

export type ShellProps = {
  groups: NavGroup[];
  user: ShellUser;
  summary: ShellSummary;
  primaryAction: { href: string; label: string; soon: boolean };
  jurisdictionLabel: string | null;
  notifications: NotificationFeedProps;
  isAdmin: boolean;
};
