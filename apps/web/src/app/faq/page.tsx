/* eslint-disable @next/next/no-img-element -- the photo is already sized (768px square); next/image optimisation isn't set up on Workers. */
import type { Metadata, Viewport } from "next";
import { Fragment } from "react";
import { PageVisit } from "@/components/page-visit";
import { BackToQuestions } from "./back-to-questions";
import { publicContainer as container, PublicFooter, PublicHeader, StartButton } from "@/components/public-page";
import { StructuredData } from "@/components/structured-data";
import { getCurrentUser } from "@/lib/auth";
import { colors } from "@/lib/design-tokens.generated";
import { ABOUT, faqGroups, faqStructuredData, parseInline, QUESTIONS_INTRO, questionId } from "@/lib/faq-content";
import { PUBLIC_ROBOTS } from "@/lib/site";
import { exploreIsOpen } from "@/lib/explore-access";

// The FAQ page, starting with About Sunset Soul (MVP PRD 6.13b; Build Spec SEO and AEO, section 6;
// words in lib/faq-content.ts). Public and listed in search; signed-in people see it too, with Your
// Journal in place of Sign in. Every answer is in the HTML from the start, open, so search engines
// and AI tools can read it. Always dark, with the About section in the homepage's cream style.
// The top bar stays in view, and Back to questions waits at the bottom once past Jump to (#98).

const TITLE = "About Sunset Soul and FAQ · Keeping and sharing your sunsets";
const DESCRIPTION =
  "Meet Louise and Steve, who created Sunset Soul, and find answers about keeping your sunset photos with the stories behind them and sharing them with family and friends.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  robots: PUBLIC_ROBOTS,
  alternates: { canonical: "/faq" },
  // The homepage's picture is reused for the link preview.
  openGraph: {
    type: "website",
    siteName: "Sunset Soul",
    url: "/faq",
    title: TITLE,
    description: DESCRIPTION,
    images: [{ url: "/og-home.jpg", type: "image/jpeg", width: 1200, height: 630, alt: "A golden sunset over the ocean" }],
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: ["/og-home.jpg"] },
};

export const viewport: Viewport = { colorScheme: "dark", themeColor: colors.dark.surfacePage };

function Answer({ paragraph }: { paragraph: string }) {
  return (
    <p className="text-body text-ink-story">
      {parseInline(paragraph).map((piece, i) =>
        piece.href ? (
          <a key={i} href={piece.href} className="underline">
            {piece.text}
          </a>
        ) : piece.bold ? (
          <strong key={i} className="font-bold text-ink">
            {piece.text}
          </strong>
        ) : (
          <Fragment key={i}>{piece.text}</Fragment>
        ),
      )}
    </p>
  );
}

function Chevron() {
  return (
    <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

export default async function FaqPage() {
  const signedIn = Boolean(await getCurrentUser().catch(() => null));
  const groups = faqGroups(await exploreIsOpen());
  return (
    <div data-homepage className="ss-theme-dark flex flex-1 flex-col bg-surface text-ink">
      <PageVisit />
      <StructuredData data={faqStructuredData(groups)} />
      <PublicHeader signedIn={signedIn} logoHref="/" sticky />

      <main className="flex flex-1 flex-col">
        <section id="about" aria-labelledby="about-heading" className="ss-theme-light scroll-mt-22 min-[900px]:scroll-mt-28 bg-surface py-12 min-[900px]:py-20">
          <div className={`${container} grid gap-8 min-[900px]:grid-cols-[minmax(0,22rem)_1fr] min-[900px]:items-center min-[900px]:gap-16`}>
            <img
              src={ABOUT.photo.src}
              alt={ABOUT.photo.alt}
              width={ABOUT.photo.width}
              height={ABOUT.photo.height}
              fetchPriority="high"
              className="aspect-square w-full rounded-[1.5rem] object-cover min-[900px]:order-first"
            />
            <div className="flex flex-col gap-5">
              <h1 id="about-heading" className="text-display min-[900px]:text-[3.5rem] min-[900px]:leading-[1.1]">
                {ABOUT.heading}
              </h1>
              {ABOUT.paragraphs.map((p) => (
                <p key={p} className="text-body text-ink-story">
                  {p}
                </p>
              ))}
            </div>
          </div>
        </section>

        <section id="questions" aria-labelledby="questions-heading" className="scroll-mt-22 min-[900px]:scroll-mt-28 py-12 min-[900px]:py-20">
          <div className={`${container} flex max-w-[48rem] flex-col gap-6`}>
            <h2 id="questions-heading" className="text-title-1 min-[900px]:text-[3rem] min-[900px]:leading-[1.15]">
              Questions about Sunset Soul
            </h2>
            <p className="text-body text-ink-story">{QUESTIONS_INTRO}</p>

            <nav id="jump-to-list" aria-labelledby="jump-to" className="rounded-ss-lg bg-surface-raised px-5 py-4">
              <p id="jump-to" className="text-caption font-bold text-ink-muted">
                Jump to
              </p>
              <ul className="mt-1 flex flex-col divide-y divide-divider">
                {groups.map((group) => (
                  <li key={group.id}>
                    <a href={`#${group.id}`} className="flex min-h-12 items-center justify-between gap-4 py-2 text-body">
                      {group.title}
                      <Chevron />
                    </a>
                  </li>
                ))}
              </ul>
            </nav>

            {groups.map((group) => (
              <section key={group.id} id={group.id} aria-labelledby={`${group.id}-heading`} className="scroll-mt-22 min-[900px]:scroll-mt-28 pt-6">
                <h2 id={`${group.id}-heading`} className="text-title-1">
                  {group.title}
                </h2>
                <div className="mt-2 flex flex-col divide-y divide-divider">
                  {group.questions.map((q) => {
                    const id = questionId(q.question);
                    return (
                      <article key={id} id={id} aria-labelledby={`${id}-q`} className="flex scroll-mt-22 min-[900px]:scroll-mt-28 flex-col gap-3 py-6">
                        <h3 id={`${id}-q`} className="text-title-3">
                          {q.question}
                        </h3>
                        {q.answer.map((paragraph) => (
                          <Answer key={paragraph} paragraph={paragraph} />
                        ))}
                      </article>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        </section>

        <section aria-labelledby="closing-heading" className="border-t border-divider py-16 min-[900px]:py-24">
          <div className={`${container} flex flex-col items-center gap-6 text-center`}>
            <h2 id="closing-heading" className="text-title-1 min-[900px]:text-[3rem] min-[900px]:leading-[1.15]">
              Have a sunset photo you love?
            </h2>
            <p className="max-w-[44rem] text-body text-ink-story">Start with one you already have. Keep it private, or share it with someone special.</p>
            <StartButton from="faq" signedIn={signedIn} centered />
          </div>
        </section>
      </main>

      <div id="faq-footer">
        <PublicFooter />
      </div>
      <BackToQuestions />
    </div>
  );
}
