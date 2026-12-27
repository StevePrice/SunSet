"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const link = "inline-flex min-h-12 items-center underline";

/** The footer's links; the root layout can't see the path, so this part runs in the browser too. */
export function FooterLinks() {
  const sharePage = usePathname().startsWith("/s/");
  return (
    <nav aria-label="Sunset Soul" className="flex flex-wrap items-center justify-center gap-x-6">
      {!sharePage && (
        <>
          {/* ?from=app: signed-in people see the homepage instead of being sent to their Journal. */}
          <Link href="/?from=app" className={link}>
            Home page
          </Link>
          <Link href="/faq" className={link}>
            FAQ
          </Link>
        </>
      )}
      <Link href="/privacy" className={link}>
        Privacy
      </Link>
      <Link href="/terms" className={link}>
        Terms
      </Link>
    </nav>
  );
}
