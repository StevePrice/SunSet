"use client";

import { useEffect, useRef, useState } from "react";

/**
 * A story on the Share Page (PRD 6.9a, decided November 28, 2026): the first four lines, with
 * Read more when there's more. The whole story is in the page, so search and screen readers get
 * all of it; Read more only shows when the text is actually cut.
 */
export function ReadMore({ text, className = "" }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [open, setOpen] = useState(false);
  const [cut, setCut] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setCut(el.scrollHeight > el.clientHeight + 1);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="flex flex-col items-start gap-1">
      <p ref={ref} className={`${className} ${open ? "" : "line-clamp-4"}`}>
        {text}
      </p>
      {(cut || open) && (
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="inline-flex min-h-12 items-center text-label font-bold underline"
        >
          {open ? "Show less" : "Read more"}
        </button>
      )}
    </div>
  );
}
