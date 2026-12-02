import Link from "next/link";

import { OfinMark } from "@/components/brand/ofin-mark";
import { siteConfig } from "@/config/site";

type ErrorStageProps = { code: string; title: string; description: string; children?: React.ReactNode };

/** Full-screen ruled stage for 404 and error pages, matching the auth screens. */
export function ErrorStage({ code, title, description, children }: ErrorStageProps) {
  return (
    <div className="relative flex min-h-svh flex-col overflow-hidden bg-paper text-ink">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <span className="absolute inset-x-0 top-[7.5rem] h-px bg-ink/10" />
        <span className="absolute inset-x-0 bottom-[7.5rem] h-px bg-ink/10" />
        <span className="absolute inset-y-0 left-[16%] hidden w-px bg-ink/10 lg:block" />
        <span className="absolute inset-y-0 left-[30%] hidden w-px bg-ink/10 lg:block" />
        <span className="absolute inset-y-0 left-[70%] hidden w-px bg-ink/10 lg:block" />
        <span className="absolute inset-y-0 left-[84%] hidden w-px bg-ink/10 lg:block" />
      </div>
      <div className="relative flex h-[7.5rem] items-center px-6 lg:px-8">
        <Link href="/" className="inline-flex items-center gap-2 text-lg font-medium tracking-[-0.04em] outline-none focus-visible:outline-2 focus-visible:outline-cobalt">
          <OfinMark className="size-6" />
          {siteConfig.name}
        </Link>
      </div>
      <main id="main" className="relative flex flex-1 items-center justify-center px-6">
        <div className="flex max-w-xl flex-col items-center text-center">
          <p className="font-mono text-[clamp(4.5rem,14vw,9rem)] leading-none tracking-[-0.04em] text-ink">{code}</p>
          <h1 className="mt-6 text-[clamp(1.75rem,3.4vw,2.5rem)] leading-[1.05] tracking-[-0.04em]">{title}</h1>
          <p className="mt-3 text-ink/65">{description}</p>
          {children ? <div className="mt-8 flex flex-wrap justify-center gap-2">{children}</div> : null}
        </div>
      </main>
      <div className="relative h-[7.5rem]" />
    </div>
  );
}
