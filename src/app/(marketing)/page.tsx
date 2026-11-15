import Link from "next/link";

import { Button } from "@/components/ui/button";
import { routes, siteConfig } from "@/config/site";

export default function LandingPage() {
  return (
    <section className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center gap-6 px-4 py-20 text-center">
      <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
        {siteConfig.name}
      </h1>
      <p className="max-w-xl text-lg text-pretty text-muted-foreground">{siteConfig.description}</p>
      <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
        <Button size="lg" asChild className="h-11 px-5">
          <Link href={`${routes.signUp}?role=client`}>I need legal help</Link>
        </Button>
        <Button size="lg" variant="outline" asChild className="h-11 px-5">
          <Link href={`${routes.signUp}?role=lawyer`}>I&apos;m a lawyer</Link>
        </Button>
      </div>
      <p className="text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href={routes.signIn} className="font-medium text-foreground underline underline-offset-4">
          Sign in
        </Link>
      </p>
    </section>
  );
}
