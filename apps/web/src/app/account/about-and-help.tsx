import Link from "next/link";
import type { ReactNode } from "react";

// About Sunset Soul and Questions and help on the You screen (PRD 6.13c, picture L1): one card, two
// rows, under Invite a friend. Rows, not buttons, so the screen keeps its one main action.

const iconProps = {
  "aria-hidden": true,
  width: 26,
  height: 26,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  className: "shrink-0",
} as const;

// A sun on the horizon, like the brand mark.
const sunIcon = (
  <svg {...iconProps}>
    <path d="M3 18h18M7 18a5 5 0 0 1 10 0M12 6v2M5.6 9.6 7 11M18.4 9.6 17 11" />
  </svg>
);
// Shapes from Lucide (https://lucide.dev), ISC licence.
const questionIcon = (
  <svg {...iconProps}>
    <circle cx="12" cy="12" r="9.5" />
    <path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01" />
  </svg>
);

function Row({ href, icon, title, hint }: { href: string; icon: ReactNode; title: string; hint: string }) {
  return (
    <li>
      <Link href={href} className="flex min-h-16 items-center gap-4 px-4 py-3 hover:bg-surface-sunken">
        {icon}
        <span className="flex flex-1 flex-col">
          <span className="text-label font-bold">{title}</span>
          <span className="text-caption text-ink-muted">{hint}</span>
        </span>
        <svg {...iconProps} width={22} height={22}>
          <path d="m9 18 6-6-6-6" />
        </svg>
      </Link>
    </li>
  );
}

export function AboutAndHelp() {
  return (
    <nav aria-label="About and help">
      <ul className="flex flex-col divide-y divide-divider overflow-hidden rounded-ss-lg bg-surface-raised">
        {/* ?from=app: the homepage, without sending signed-in people on to their Journal. */}
        <Row href="/?from=app" icon={sunIcon} title="About Sunset Soul" hint="Opens the home page" />
        <Row href="/faq?from=you_screen" icon={questionIcon} title="Questions and help" hint="Opens the FAQ" />
      </ul>
    </nav>
  );
}
