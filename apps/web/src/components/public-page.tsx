import Link from "next/link";
import { ButtonAnchor, ButtonLink } from "@/components/button";
import { Logo } from "@/components/logo";
import { CONTACT_EMAIL } from "@/lib/site";

// What the public pages share (the homepage and the FAQ, MVP PRD 6.13): always dark, the logo and
// Sign in (or Your Journal for signed-in people) at the top, no menu, and the footer with FAQ ·
// About · Privacy · Terms · Feedback. The page puts data-homepage on its outer element, which keeps
// the browser's background navy and hides the app's copyright line (globals.css).

/** 16px side gutters on phones; on desktop the content is up to 1200px wide. */
export const publicContainer = "mx-auto w-full max-w-[75rem] px-4 min-[900px]:px-10";

const FEEDBACK = `mailto:${CONTACT_EMAIL}?subject=Sunset%20Soul%20feedback`;

/** The logo links to the homepage from other public pages; the homepage's own logo is just the logo. */
/** `sticky` keeps it in view while the page scrolls (the FAQ, #98). */
export function PublicHeader({ signedIn, logoHref, sticky = false }: { signedIn: boolean; logoHref?: string; sticky?: boolean }) {
  const logo = <Logo layout="horizontal" width={157} theme="dark" className="h-[2.125rem] w-auto min-[900px]:h-[2.625rem]" />;
  return (
    <header className={`border-b border-divider ${sticky ? "sticky top-0 z-20 bg-surface" : ""}`}>
      <div className={`${publicContainer} flex min-h-18 items-center justify-between min-[900px]:min-h-24`}>
        {logoHref ? (
          <Link href={logoHref} aria-label="Sunset Soul, the home page" className="inline-flex min-h-12 items-center">
            {logo}
          </Link>
        ) : (
          logo
        )}
        {signedIn ? (
          <Link href="/journal" className="inline-flex min-h-12 items-center text-label font-bold underline">
            Your Journal
          </Link>
        ) : (
          <Link href="/sign-in" className="inline-flex min-h-12 items-center text-label font-bold underline">
            Sign in
          </Link>
        )}
      </div>
    </header>
  );
}

export function PublicFooter() {
  const link = "inline-flex min-h-12 items-center underline";
  return (
    <footer className="border-t border-divider">
      <div className={`${publicContainer} flex flex-col-reverse items-center gap-2 py-6 min-[900px]:flex-row min-[900px]:justify-between min-[900px]:py-8`}>
        <small className="text-caption text-ink-muted">© {new Date().getFullYear()} Sunset Soul</small>
        <nav aria-label="About Sunset Soul" className="flex flex-wrap justify-center gap-x-6 text-caption">
          <Link href="/faq#questions" className={link}>
            FAQ
          </Link>
          <Link href="/faq#about" className={link}>
            About
          </Link>
          <Link href="/privacy" className={link}>
            Privacy
          </Link>
          <Link href="/terms" className={link}>
            Terms
          </Link>
          <a href={FEEDBACK} className={link}>
            Feedback
          </a>
        </nav>
      </div>
    </footer>
  );
}

/** Which Start your own Journal button: on the homepage (hero, closing) or the FAQ. */
export type StartFrom = "hero" | "closing" | "faq";

/**
 * Start your own Journal, or Go to your Journal for signed-in people (without the beta line). A
 * plain link, not next/link: /join counts the tap, so it mustn't be prefetched.
 */
export function StartButton({ from, signedIn, centered = false }: { from: StartFrom; signedIn: boolean; centered?: boolean }) {
  const width = "w-full min-[900px]:w-auto min-[900px]:px-10";
  return (
    <div className={`flex w-full flex-col gap-3 ${centered ? "items-center" : "items-center min-[900px]:items-start"}`}>
      {signedIn ? (
        <ButtonLink href="/journal" variant="action" className={width}>
          Go to your Journal
        </ButtonLink>
      ) : (
        <>
          <ButtonAnchor href={`/join?from=${from}`} variant="action" className={width}>
            Start your own Journal
          </ButtonAnchor>
          <p className="text-caption text-ink-muted">Free during beta. Nothing to download.</p>
        </>
      )}
    </div>
  );
}
