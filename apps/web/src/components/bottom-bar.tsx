import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { grid, Icon, person } from "@/components/app-nav";
import { getCurrentUser } from "@/lib/auth";
import { withDrizzle } from "@/lib/db";
import { hasNewResponses } from "@/lib/responses";

// The bottom bar (Phase 4e, Build Spec 2.1), on signed-in pages only. Its own file because the dot
// reads the database, and client screens import app-nav.tsx for the Back links.

export type Tab = "journal" | "you";

/**
 * The dot on the Journal tab when a friend has responded and the owner hasn't opened that sunset
 * yet (MVP PRD 6.9b, K1). Only while another tab is current: the Journal's own cards say it.
 * Loads after the page.
 */
async function NewResponsesDot() {
  const user = await getCurrentUser();
  if (!user || !(await withDrizzle((db) => hasNewResponses(db, user.id)))) return null;
  return (
    <>
      <span aria-hidden className="absolute -top-0.5 -right-1 size-2.5 rounded-full bg-ink-accent" />
      <span className="sr-only">, something new from friends</span>
    </>
  );
}

/**
 * The bottom bar: Journal and You, each with its word under the icon. The current tab is ink and
 * bold, the other muted. Pages with the bar get bottom padding from globals.css, so the copyright
 * line ends above it.
 */
export function BottomBar({ current }: { current: Tab }) {
  const tabs: { tab: Tab; href: string; label: string; icon: ReactNode }[] = [
    { tab: "journal", href: "/journal", label: "Journal", icon: grid },
    { tab: "you", href: "/account", label: "You", icon: person },
  ];
  return (
    <nav
      aria-label="Main"
      data-bottom-bar
      className="fixed inset-x-0 bottom-0 z-10 border-t border-divider bg-surface pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="mx-auto flex max-w-2xl">
        {tabs.map(({ tab, href, label, icon }) => {
          const selected = tab === current;
          return (
            <li key={tab} className="flex-1">
              <Link
                href={href}
                aria-current={selected ? "page" : undefined}
                className={`flex min-h-16 flex-col items-center justify-center gap-1 py-2 text-caption ${selected ? "font-bold text-ink" : "text-ink-muted"}`}
              >
                <span className="relative">
                  <Icon>{icon}</Icon>
                  {tab === "journal" && !selected && (
                    <Suspense fallback={null}>
                      <NewResponsesDot />
                    </Suspense>
                  )}
                </span>
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
