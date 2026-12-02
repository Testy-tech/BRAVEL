import type { Metadata } from "next";
import { Suspense } from "react";

import { AskContent } from "@/components/ask/ask-page";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Ask a question" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function AskPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<Skeleton className="mx-auto h-[28rem] w-full max-w-3xl" />}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({ searchParams }: { searchParams: SearchParams }) {
  const q = (await searchParams).q;
  const question = typeof q === "string" && q.trim().length >= 3 ? q.trim().slice(0, 2000) : null;
  return <AskContent chatId={null} question={question} />;
}
