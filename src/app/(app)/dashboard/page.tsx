import type { Metadata } from "next";
import { Suspense } from "react";
import {
  BookOpenIcon,
  FileTextIcon,
  MessageCircleQuestionIcon,
  ScrollTextIcon,
  UserRoundIcon,
  UsersIcon,
  type LucideIcon,
} from "lucide-react";

import { JurisdictionBadge } from "@/components/jurisdiction/jurisdiction-badge";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { isProfessionalRole } from "@/lib/roles";
import { getJurisdictionLabel } from "@/server/queries/jurisdictions";
import { requireProfile } from "@/server/queries/profile";

export const metadata: Metadata = { title: "Dashboard" };

type FeatureCard = { title: string; description: string; Icon: LucideIcon };

const lawyerCards: FeatureCard[] = [
  {
    title: "Legal research",
    description: "Ask questions and get answers grounded in statutes and judgments, with citations.",
    Icon: BookOpenIcon,
  },
  {
    title: "Drafting templates",
    description: "Jurisdiction-specific templates for common legal documents.",
    Icon: FileTextIcon,
  },
  {
    title: "Case summarizer",
    description: "Turn long judgments into structured summaries.",
    Icon: ScrollTextIcon,
  },
  {
    title: "My profile",
    description: "Your verified lawyer profile, visible to clients looking for help.",
    Icon: UserRoundIcon,
  },
];

const clientCards: FeatureCard[] = [
  {
    title: "Ask a legal question",
    description: "Get general legal information in plain language.",
    Icon: MessageCircleQuestionIcon,
  },
  {
    title: "Find a lawyer",
    description: "Get matched with a verified lawyer in your jurisdiction.",
    Icon: UsersIcon,
  },
];

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent />
    </Suspense>
  );
}

async function DashboardContent() {
  const profile = await requireProfile();
  const jurisdictionLabel = await getJurisdictionLabel(profile.defaultJurisdictionId);
  const firstName = profile.fullName?.trim().split(/\s+/)[0];
  const cards = isProfessionalRole(profile.role) ? lawyerCards : clientCards;

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          {firstName ? `Welcome, ${firstName}` : "Welcome"}
        </h1>
        <div className="flex flex-wrap items-center gap-2 text-muted-foreground">
          <span>Your current jurisdiction:</span>
          <JurisdictionBadge label={jurisdictionLabel} />
        </div>
      </div>

      <ul className="grid gap-4 sm:grid-cols-2">
        {cards.map(({ title, description, Icon }) => (
          <li key={title}>
            <Card className="h-full">
              <CardHeader>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="flex size-9 items-center justify-center rounded-lg bg-muted">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <Badge variant="secondary">Coming soon</Badge>
                </div>
                <CardTitle>{title}</CardTitle>
                <CardDescription>{description}</CardDescription>
              </CardHeader>
            </Card>
          </li>
        ))}
      </ul>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="flex flex-col gap-8" aria-busy="true" aria-label="Loading dashboard">
      <div className="flex flex-col gap-3">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-6 w-72" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Skeleton className="h-36 w-full rounded-xl" />
        <Skeleton className="h-36 w-full rounded-xl" />
      </div>
    </div>
  );
}
