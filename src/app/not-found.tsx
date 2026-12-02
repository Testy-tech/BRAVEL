import type { Metadata } from "next";
import Link from "next/link";

import { ErrorStage } from "@/components/app/error-stage";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Page not found", robots: { index: false } };

export default function NotFound() {
  return (
    <ErrorStage code="404" title="This page isn't here" description="The link may be old, or the page may have moved.">
      <Button size="lg" asChild>
        <Link href="/">Go to the homepage</Link>
      </Button>
      <Button size="lg" variant="outline" asChild>
        <Link href="/dashboard">Open your dashboard</Link>
      </Button>
    </ErrorStage>
  );
}
