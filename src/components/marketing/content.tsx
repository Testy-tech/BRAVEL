import type { ComponentType } from "react";

import {
  AskScene,
  ConsentScene,
  DraftScene,
  FindLawyerScene,
  JurisdictionScene,
  ResearchScene,
} from "@/components/marketing/illustrations/feature-scenes";
import { VerifiedPortrait } from "@/components/marketing/illustrations/rail-art";

/** Landing-page section ids (used by the navbar, rail and footer). */
export const sectionIds = {
  ask: "ask",
  features: "features",
  how: "how-it-works",
  lawyers: "for-lawyers",
  pricing: "pricing",
  coverage: "coverage",
} as const;

export type Scene = ComponentType<{ className?: string }>;

export type Feature = {
  title: string;
  audience: "For clients" | "For lawyers" | "For everyone";
  description: string;
  Scene: Scene;
};

export const features: Feature[] = [
  {
    title: "Ask a legal question",
    audience: "For clients",
    description:
      "Describe what is happening in your own words. Get general information in plain language, drawn from the actual law, with every source shown.",
    Scene: AskScene,
  },
  {
    title: "Find a verified lawyer",
    audience: "For clients",
    description:
      "When you need a person, get matched with lawyers who practise where you live and in the area you need. Every one is checked before they appear.",
    Scene: FindLawyerScene,
  },
  {
    title: "Research with citations",
    audience: "For lawyers",
    description:
      "Answers grounded only in statutes and judgments from a verified library. Every citation links to its source. If nothing relevant is found, it says so.",
    Scene: ResearchScene,
  },
  {
    title: "Draft from templates",
    audience: "For lawyers",
    description: "Jurisdiction-specific templates for common documents, ready to adapt to the matter in front of you.",
    Scene: DraftScene,
  },
  {
    title: "Share with consent",
    audience: "For everyone",
    description:
      "Your details never reach a lawyer until you say so. You choose who sees what, and you can withdraw at any time.",
    Scene: ConsentScene,
  },
  {
    title: "Choose your jurisdiction",
    audience: "For everyone",
    description:
      "Every answer, draft and match runs on the jurisdiction you pick. Lagos State first, with more of Nigeria to follow.",
    Scene: JurisdictionScene,
  },
];

export type NavMenuItem = { label: string; Scene: Scene };

export type NavItem = {
  label: string;
  id: string;
  menu?: { allLabel: string; items: NavMenuItem[] };
};

export const navItems: NavItem[] = [
  {
    label: "Features",
    id: sectionIds.features,
    menu: {
      allLabel: "All features",
      items: features.map(({ title, Scene }) => ({ label: title, Scene })),
    },
  },
  { label: "How it works", id: sectionIds.how },
  {
    label: "For lawyers",
    id: sectionIds.lawyers,
    menu: {
      allLabel: "All lawyer tools",
      items: [
        { label: "Research chat", Scene: ResearchScene },
        { label: "Drafting templates", Scene: DraftScene },
        { label: "Case summaries", Scene: AskScene },
        { label: "Verified profile", Scene: VerifiedPortrait },
        { label: "Client requests", Scene: ConsentScene },
      ],
    },
  },
  { label: "Coverage", id: sectionIds.coverage },
  { label: "Pricing", id: sectionIds.pricing },
];

/** Example questions typed into the hero prompt. Kept general on purpose. */
export const examplePrompts = {
  client: [
    "Can my landlord increase my rent without notice?",
    "What should a tenancy agreement include?",
    "How do I check who owns a piece of land?",
    "What are my rights if my employer stops paying me?",
  ],
  lawyer: [
    "Notice periods for recovery of premises in Lagos",
    "Judgments on the validity of an unregistered deed",
    "Draft a demand letter for unpaid rent",
    "Summarise this Court of Appeal judgment",
  ],
} as const;

export const topicChips = [
  { label: "Tenancy", className: "bg-coral" },
  { label: "Land & property", className: "bg-lilac" },
  { label: "Employment", className: "bg-lime" },
  { label: "Family", className: "bg-blush" },
  { label: "Business", className: "bg-sun" },
] as const;
