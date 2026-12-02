import Link from "next/link";

import { Reveal } from "@/components/motion/reveal";
import { cn } from "@/lib/utils";

export type MoreWay = { title: string; href: string; art: React.ReactNode; soon?: boolean };

/** "More ways to use Ofin": illustrated shortcuts under the prompt. */
export function MoreWays({ heading, items }: { heading: string; items: MoreWay[] }) {
  return (
    <div className="border-b border-ink/10">
      <div className="mx-auto max-w-[46rem] border-x border-ink/10 px-6 pt-14 pb-16">
        <h2 className="text-center text-[1.0625rem] tracking-[-0.02em] text-ink">{heading}</h2>
        <Reveal on="mount" delay={0.6} className={cn("mt-6 grid gap-3", items.length > 2 ? "sm:grid-cols-3" : "sm:grid-cols-2")}>
          {items.map((item) => {
            const body = (
              <>
                <span className="block aspect-[16/10] overflow-hidden bg-paper-deep transition-colors duration-500 group-hover:bg-lime/60" aria-hidden="true">
                  <span className="block size-full transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04]">{item.art}</span>
                </span>
                <span className="mt-2 flex items-center justify-between gap-2 text-[0.8125rem] text-ink">
                  {item.title}
                  {item.soon ? <span className="font-mono text-[0.5625rem] tracking-[0.1em] text-ink/45">SOON</span> : null}
                </span>
              </>
            );
            return item.soon ? (
              <div key={item.title} aria-disabled="true" className="group cursor-not-allowed opacity-80">
                {body}
              </div>
            ) : (
              <Link key={item.title} href={item.href} className="group outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cobalt">
                {body}
              </Link>
            );
          })}
        </Reveal>
      </div>
    </div>
  );
}
