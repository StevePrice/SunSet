import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/logo";

// App navigation (Phase 4e, Build Spec 2.1), on the Journal, Entry Detail, Afterglow and You:
// - AppHeader: the logo (or a Back link) on the left and the New sunset button on the right, the
//   only place to start a new sunset;
// - BottomBar (bottom-bar.tsx, kept apart because it reads the database): Journal · Explore · You,
//   fixed to the bottom of the screen.
// Not on Welcome, New sunset, the story screens or recording (they keep Back or Cancel), and never
// on the Share Page.

// Line icons, 24×24, drawn in currentColor. Shapes from Lucide (https://lucide.dev), ISC licence.
export function Icon({ children, size = 24 }: { children: ReactNode; size?: number }) {
  return (
    <svg
      aria-hidden
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="shrink-0"
    >
      {children}
    </svg>
  );
}

export const camera = (
  <>
    <path d="M13.997 4a2 2 0 0 1 1.76 1.05l.486.9A2 2 0 0 0 18.003 7H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1.997a2 2 0 0 0 1.759-1.048l.489-.904A2 2 0 0 1 10.004 4z" />
    <circle cx="12" cy="13" r="3" />
  </>
);
export const grid = (
  <>
    <rect width="7" height="7" x="3" y="3" rx="1.5" />
    <rect width="7" height="7" x="14" y="3" rx="1.5" />
    <rect width="7" height="7" x="3" y="14" rx="1.5" />
    <rect width="7" height="7" x="14" y="14" rx="1.5" />
  </>
);
export const person = (
  <>
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21a8 8 0 0 1 16 0" />
  </>
);
export const compass = (
  <>
    <circle cx="12" cy="12" r="10" />
    <path d="m16.24 7.76-1.804 5.411a2 2 0 0 1-1.265 1.265L7.76 16.24l1.804-5.411a2 2 0 0 1 1.265-1.265z" />
  </>
);
const chevronLeft = <path d="m15 18-6-6 6-6" />;

/** The New sunset button: a secondary pill with a camera icon, 48px tall. */
export function NewSunsetButton() {
  return (
    <Link
      href="/journal/new"
      className="inline-flex min-h-12 shrink-0 items-center gap-2 rounded-ss-pill border-[1.5px] border-border-subtle bg-surface-raised px-4 text-label font-bold text-ink hover:bg-surface-sunken"
    >
      <Icon>{camera}</Icon>
      New sunset
    </Link>
  );
}

/** A Back link (chevron and word), for headers and for task screens without the header. */
export function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} className="-ml-1 inline-flex min-h-12 items-center gap-1 self-start text-label font-bold">
      <Icon>{chevronLeft}</Icon>
      {label}
    </Link>
  );
}

/** The same Back, as a button, for steps inside one screen (Sign in's Create account and Reset). */
export function BackButton({ onClick, label = "Back" }: { onClick: () => void; label?: string }) {
  return (
    <button type="button" onClick={onClick} className="-ml-1 inline-flex min-h-12 items-center gap-1 self-start text-label font-bold">
      <Icon>{chevronLeft}</Icon>
      {label}
    </button>
  );
}

/**
 * The header on signed-in screens: the horizontal logo (36px tall, linking to the Journal), or a
 * Back link on Entry Detail and Afterglow; New sunset on the right.
 */
export function AppHeader({ back }: { back?: { href: string; label: string } }) {
  return (
    <header className="flex items-center justify-between gap-3">
      {back ? (
        <BackLink {...back} />
      ) : (
        <Link href="/journal" className="inline-flex min-h-12 items-center" aria-label="Sunset Soul, your Journal">
          {/* 135px wide is 36px tall for the horizontal logo. */}
          <Logo width={135} />
        </Link>
      )}
      <NewSunsetButton />
    </header>
  );
}
