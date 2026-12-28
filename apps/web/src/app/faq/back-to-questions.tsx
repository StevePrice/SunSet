"use client";

import { useEffect, useState } from "react";

// Back to questions (#98, M6): at the bottom of the screen once the Jump to list has scrolled up
// out of view, and out of the way again at the footer. It goes to #questions, the list's section.
export function BackToQuestions() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    // Looked up on each check: arriving from the homepage, the page around this can still be
    // changing for a moment after it first renders.
    const check = () => {
      const list = document.getElementById("jump-to-list");
      const footer = document.getElementById("faq-footer");
      const past = list ? list.getBoundingClientRect().bottom < 0 : false;
      const atFooter = footer ? footer.getBoundingClientRect().top < window.innerHeight : false;
      setShow(past && !atFooter);
    };
    check();
    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    window.addEventListener("hashchange", check);
    return () => {
      window.removeEventListener("scroll", check);
      window.removeEventListener("resize", check);
      window.removeEventListener("hashchange", check);
    };
  }, []);

  if (!show) return null;
  return (
    <a
      href="#questions"
      className="fixed bottom-[calc(1.5rem+env(safe-area-inset-bottom))] left-1/2 z-20 inline-flex min-h-13 -translate-x-1/2 items-center gap-3 whitespace-nowrap rounded-ss-pill bg-ink px-7 text-label font-bold text-surface shadow-lg"
    >
      <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
        <path d="m6 15 6-6 6 6" />
      </svg>
      Back to questions
    </a>
  );
}
