import type { Metadata } from "next";
import { Suspense } from "react";

import { ResearchContent } from "@/components/research/research-page";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Research" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function ResearchPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<Skeleton className="h-[calc(100dvh-var(--spacing-nav))] w-full" />}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({ searchParams }: { searchParams: SearchParams }) {
  const q = (await searchParams).q;
  const question = typeof q === "string" && q.trim().length >= 3 ? q.trim().slice(0, 2000) : null;
  return <ResearchContent chatId={null} question={question} />;
}
