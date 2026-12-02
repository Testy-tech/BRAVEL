import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { ResearchContent } from "@/components/research/research-page";
import { Skeleton } from "@/components/ui/skeleton";
import { idSchema } from "@/lib/validation/requests";

export const metadata: Metadata = { title: "Research" };

type Params = Promise<{ id: string }>;

export default function ResearchChatPage({ params }: { params: Params }) {
  return (
    <Suspense fallback={<Skeleton className="h-[calc(100dvh-var(--spacing-nav))] w-full" />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: { params: Params }) {
  const { id } = await params;
  if (!idSchema.safeParse(id).success) notFound();
  return <ResearchContent chatId={id} question={null} />;
}
