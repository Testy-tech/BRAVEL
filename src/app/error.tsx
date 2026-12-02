"use client";

import { useEffect } from "react";
import Link from "next/link";

import { ErrorStage } from "@/components/app/error-stage";
import { Button } from "@/components/ui/button";

/** Route errors. Never shows the error message or stack to the user. */
export default function RouteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <ErrorStage
      code="ERROR"
      title="Something went wrong"
      description={error.digest ? `Please try again. If it keeps happening, quote reference ${error.digest}.` : "Please try again."}
    >
      <Button size="lg" onClick={reset}>
        Try again
      </Button>
      <Button size="lg" variant="outline" asChild>
        <Link href="/">Go to the homepage</Link>
      </Button>
    </ErrorStage>
  );
}
