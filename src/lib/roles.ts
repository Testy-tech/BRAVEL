import type { Enums } from "@/types/database";

export type UserRole = Enums<"user_role">;

export const roleLabels: Record<UserRole, string> = {
  client: "Client",
  lawyer: "Lawyer",
  firm_admin: "Firm administrator",
  platform_admin: "Platform administrator",
};

/** Lawyers and admins see the professional dashboard. */
export function isProfessionalRole(role: UserRole): boolean {
  return role !== "client";
}
