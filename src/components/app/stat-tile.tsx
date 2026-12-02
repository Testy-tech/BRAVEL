import Link from "next/link";

import { ArrowUpRightIcon } from "@/components/marketing/icons";
import { CountUp } from "@/components/motion/count-up";
import { tileClass } from "@/components/app/tile-grid";

type StatTileProps = { label: string; value: number; href?: string; hint?: string; featured?: boolean };

/** Dashboard number: mono label, large count-up figure. */
export function StatTile({ label, value, href, hint, featured }: StatTileProps) {
  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <p className="font-mono text-[0.6875rem] tracking-[0.1em] text-ink/65 uppercase">{label}</p>
        {href ? <ArrowUpRightIcon className="size-4 text-ink/50 transition-transform duration-500 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" /> : null}
      </div>
      <p className="mt-8 text-[clamp(2.5rem,4vw,3.5rem)] leading-none tracking-[-0.05em] text-ink">
        <CountUp value={value} />
      </p>
      {hint ? <p className="mt-2 font-mono text-[0.6875rem] text-ink/50">{hint}</p> : null}
    </>
  );
  if (!href) return <div className={tileClass({ featured })}>{body}</div>;
  return (
    <Link href={href} className={`group outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-cobalt ${tileClass({ featured, interactive: true })}`}>
      {body}
    </Link>
  );
}
