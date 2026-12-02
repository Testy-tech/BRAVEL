import type { SVGProps } from "react";

/**
 * Custom Ofin icon set. 24px grid, 1.75 stroke, square-ish terminals so they sit well
 * next to HAL Matex. Decorative by default (aria-hidden); give a label next to them.
 */
export type IconProps = SVGProps<SVGSVGElement>;

export function Icon({ children, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  );
}

export function ArrowUpIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M12 20V4.5M5 11.5l7-7 7 7" />
    </Icon>
  );
}

export function ArrowRightIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M4 12h15.5M12.5 5l7 7-7 7" />
    </Icon>
  );
}

export function ArrowUpRightIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M7 17 17.5 6.5M8.5 6.5h9v9" />
    </Icon>
  );
}

export function ChevronIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="m14.5 5.5-6.5 6.5 6.5 6.5" />
    </Icon>
  );
}

export function PlusIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M12 5v14M5 12h14" />
    </Icon>
  );
}

export function MenuIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M3.5 8h17M3.5 16h17" />
    </Icon>
  );
}

export function CloseIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="m5.5 5.5 13 13M18.5 5.5l-13 13" />
    </Icon>
  );
}

/** Balance scales: two pans on a beam. */
export function ScalesIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M12 3.5v16M7 20h10M4.5 7h15" />
      <path d="M6 7 3 13.5a3 3 0 0 0 6 0L6 7ZM18 7l-3 6.5a3 3 0 0 0 6 0L18 7Z" />
    </Icon>
  );
}

/** Section sign inside a page: a statute. */
export function StatuteIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M6 3h9l4 4v14H6z" />
      <path d="M15 3v4h4" />
      <path d="M13.75 10.25c-.4-.7-1.1-1-1.9-1-1 0-1.85.6-1.85 1.4 0 1.9 3.9 1.3 3.9 3.3 0 .85-.85 1.5-1.95 1.5-.85 0-1.55-.35-1.95-1" />
    </Icon>
  );
}

/** Gavel resting on a block: a judgment. */
export function GavelIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="m13.5 4.5 6 6M10.5 7.5l6 6M12 6l4.5 4.5" />
      <path d="m11.25 11.25-6.75 6.75" />
      <path d="M13 20.5h7.5" />
    </Icon>
  );
}

/** Speech bubble with a question mark. */
export function AskIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M4 5.5h16v11H10l-4.5 3.5v-3.5H4z" />
      <path d="M10.25 9.25a1.85 1.85 0 1 1 2.6 1.7c-.55.25-.85.7-.85 1.3M12 14.1v.05" />
    </Icon>
  );
}

/** Person with a rosette tick: a verified lawyer. */
export function VerifiedLawyerIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20c.6-3.4 3.2-5.5 6.5-5.5 1.4 0 2.6.35 3.6 1" />
      <path d="m17.5 12.5 1.3 1 1.6-.2.4 1.55 1.2 1.15-.75 1.45.25 1.6-1.55.5-.85 1.4-1.6-.55-1.6.55-.85-1.4-1.55-.5.25-1.6-.75-1.45 1.2-1.15.4-1.55 1.6.2z" />
      <path d="m15.9 17 1.1 1.05 2.1-2.15" />
    </Icon>
  );
}

/** Open hand holding a key: consent. */
export function ConsentIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="15.5" cy="6.5" r="2.75" />
      <path d="m13.5 8.5-4 4M10.5 11.5l1.5 1.5" />
      <path d="M2.5 15.5h3l3.5-1.5h3.5a1.5 1.5 0 0 1 0 3H10l4.5.25 5-2.75a1.4 1.4 0 0 1 1.5 2.3L15 21H5.5l-3-1.5" />
    </Icon>
  );
}

/** Pin on a folded map: jurisdiction. */
export function JurisdictionIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M3 6.5 8.5 4.5l7 2 5.5-2v13l-5.5 2-7-2-5.5 2z" />
      <path d="M8.5 4.5v13M15.5 6.5v6" />
      <path d="M17.5 13.25c0 2-2 3.75-2 3.75s-2-1.75-2-3.75a2 2 0 0 1 4 0Z" />
    </Icon>
  );
}

/** Document with a fold and a pen nib: drafting. */
export function DraftIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M13 21H5V3h9l4 4v3" />
      <path d="M14 3v4h4M8 9h5M8 12.5h3" />
      <path d="m15 20.5 1-3.5 4-4 2.5 2.5-4 4z" />
    </Icon>
  );
}

/** Stacked lines with a magnifier: research. */
export function ResearchIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M3.5 5.5h11M3.5 10h6M3.5 14.5h5" />
      <circle cx="15.5" cy="14.5" r="4" />
      <path d="m18.5 17.5 3 3" />
    </Icon>
  );
}

/** Shield with a lock: privacy. */
export function PrivacyIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M12 3 4.5 6v5.5c0 4.6 3.1 8.2 7.5 9.5 4.4-1.3 7.5-4.9 7.5-9.5V6z" />
      <rect x="9" y="11" width="6" height="4.5" rx="1" />
      <path d="M10.25 11V9.75a1.75 1.75 0 0 1 3.5 0V11" />
    </Icon>
  );
}

/** Quote marks over lines: a summary. */
export function SummaryIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M4 9.5c0-2.2 1-3.6 3-4.5M4 9.5h3v3.5H4zM10.5 9.5c0-2.2 1-3.6 3-4.5M10.5 9.5h3v3.5h-3z" />
      <path d="M4 17h16M4 20.5h10" />
    </Icon>
  );
}
