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

// A shield: the admin pages.
const shieldIcon = (
  <svg {...iconProps}>
    <path d="M12 3 5 6v5c0 4.5 3 8.3 7 10 4-1.7 7-5.5 7-10V6l-7-3Z" />
  </svg>
);

// Two prints, one on the other: sunsets friends sent.
const printsIcon = (
  <svg {...iconProps}>
    <rect x="3" y="6" width="13" height="13" rx="1.5" />
    <path d="M8 3.5h11.5a1.5 1.5 0 0 1 1.5 1.5v11.5M3 15.5l3.5-3.5 3 3 2-2 4.5 4.5" />
  </svg>
);

function Row({ href, icon, title, hint, badge }: { href: string; icon: ReactNode; title: string; hint: string; badge?: string }) {
  return (
    <li>
      <Link href={href} className="flex min-h-16 items-center gap-4 px-4 py-3 hover:bg-surface-sunken">
        {icon}
        <span className="flex flex-1 flex-col">
          <span className="text-label font-bold">{title}</span>
          <span className="text-caption text-ink-muted">{hint}</span>
        </span>
        {badge && <span className="rounded-ss-pill bg-reaction-selected px-2.5 py-0.5 text-caption font-bold text-on-reaction">{badge}</span>}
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

/** Sent to you (Phase 4g, Build Spec 2.10): sunsets friends sent back, with a count of new ones. */
export function SentToYouRow({ newCount }: { newCount: number }) {
  return (
    <nav aria-label="Sent to you">
      <ul className="overflow-hidden rounded-ss-lg bg-surface-raised">
        <Row href="/account/sent-to-you" icon={printsIcon} title="Sent to you" hint="Sunsets friends sent you" badge={newCount ? `${newCount} new` : undefined} />
      </ul>
    </nav>
  );
}

/** Admin (admin accounts only): the admin pages, with how many Explore reports wait for a look. */
export function AdminRow({ toReview }: { toReview: number }) {
  return (
    <nav aria-label="Admin">
      <ul className="overflow-hidden rounded-ss-lg bg-surface-raised">
        <Row href="/admin" icon={shieldIcon} title="Admin" hint="Users, Explore reports, Rate photos" badge={toReview ? `${toReview} to review` : undefined} />
      </ul>
    </nav>
  );
}
