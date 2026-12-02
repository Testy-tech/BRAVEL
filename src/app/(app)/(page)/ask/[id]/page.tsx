import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { AskContent } from "@/components/ask/ask-page";
import { Skeleton } from "@/components/ui/skeleton";
import { idSchema } from "@/lib/validation/requests";

export const metadata: Metadata = { title: "Ask a question" };

export default function AskChatPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<Skeleton className="mx-auto h-[28rem] w-full max-w-3xl" />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!idSchema.safeParse(id).success) notFound();
  return <AskContent chatId={id} question={null} />;
}
