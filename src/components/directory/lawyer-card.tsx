import Link from "next/link";

import { tileClass } from "@/components/app/tile-grid";
import { LawyerAvatar } from "@/components/directory/lawyer-avatar";
import { VerifiedBadge } from "@/components/lawyer/verified-badge";
import { routes } from "@/config/site";
import type { DirectoryLawyer } from "@/server/queries/directory";

/** One directory result. The whole tile is the link; contact details are never shown here. */
export function LawyerCard({ lawyer, scopeLabel }: { lawyer: DirectoryLawyer; scopeLabel: string | null }) {
  const facts = [lawyer.officeCity, lawyer.yearOfCall ? `Called ${lawyer.yearOfCall}` : null].filter(Boolean).join(" · ");
  return (
    <li className={tileClass({ interactive: true })}>
      <div className="flex items-start gap-4">
        <LawyerAvatar name={lawyer.name} photoPath={lawyer.photoPath} className="size-14 text-sm" />
        <div className="flex min-w-0 flex-col items-start gap-1.5">
          <h3 className="text-lg leading-tight tracking-[-0.02em] text-ink">
            <Link href={`${routes.lawyers}/${lawyer.id}`} className="outline-none after:absolute after:inset-0 focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-cobalt">
              {lawyer.name}
            </Link>
          </h3>
          <VerifiedBadge />
        </div>
      </div>
      {lawyer.headline ? <p className="mt-4 line-clamp-2 text-sm text-ink/75">{lawyer.headline}</p> : null}
      <p className="mt-4 font-mono text-[0.625rem] leading-relaxed tracking-[0.08em] text-ink/60 uppercase">{lawyer.practiceAreas.slice(0, 3).join(" · ")}</p>
      <div className="mt-auto flex items-end justify-between gap-3 pt-6">
        <p className="text-xs text-ink/60">{facts}</p>
        {scopeLabel ? <span className="shrink-0 bg-ink/5 px-1.5 py-1 font-mono text-[0.5625rem] tracking-[0.1em] text-ink/70 uppercase">{scopeLabel}</span> : null}
      </div>
    </li>
  );
}
