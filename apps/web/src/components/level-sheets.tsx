"use client";

// The two small level sheets (Rarity Levels PRD 4.1 and step 4): "How levels work" (H10) and the
// Score details "It was once in a lifetime" reminder.
import { useEffect } from "react";
import { BottomSheet } from "@/components/bottom-sheet";
import { buttonClass } from "@/components/button";
import { RaysMark } from "@/components/level-mark";

function CloseButton({ onClose }: { onClose: () => void }) {
  return (
    <button type="button" onClick={onClose} aria-label="Close" className="-mr-2 inline-flex size-12 shrink-0 items-center justify-center">
      <svg aria-hidden width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
        <path d="M6 6l12 12M18 6L6 18" />
      </svg>
    </button>
  );
}

/** Closes on Escape, like the other sheets' Close button. */
function useEscape(onClose: () => void) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
}

export function SheetHeader({ id, title, onClose }: { id: string; title: string; onClose: () => void }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <h2 id={id} className="font-serif text-title-1">
        {title}
      </h2>
      <CloseButton onClose={onClose} />
    </div>
  );
}

const LEVELS = [
  { level: 0, name: "Everyday", text: "No mark. Most sunsets are, and every one is worth keeping." },
  { level: 1, name: "Special", text: "Worth a second look, or a moment that mattered." },
  { level: 2, name: "Extraordinary", text: "Stands out from most sunsets." },
  { level: 3, name: "Once in a Lifetime", text: "The kind you remember for years." },
] as const;

export function HowLevelsSheet({ onClose }: { onClose: () => void }) {
  useEscape(onClose);
  return (
    <BottomSheet labelledBy="how-levels-title">
      <SheetHeader id="how-levels-title" title="How levels work" onClose={onClose} />
      <ul className="flex flex-col gap-4">
        {LEVELS.map((l) => (
          <li key={l.name} className="grid grid-cols-[3.5rem_1fr] items-start gap-4">
            {l.level === 0 ? (
              <span aria-hidden className="mt-1 h-9 w-14 rounded-ss-pill border border-dashed border-border-subtle" />
            ) : (
              <span aria-hidden className="mt-1 inline-flex h-9 w-14 items-center justify-center rounded-ss-pill bg-score text-on-score">
                <RaysMark level={l.level} size={28} />
              </span>
            )}
            <span className="flex flex-col">
              <strong className="text-label">{l.name}</strong>
              <span className="text-caption text-ink-muted">{l.text}</span>
            </span>
          </li>
        ))}
      </ul>
      <hr className="border-divider" />
      <p className="font-serif text-title-2">Your photo sets the starting level. Your story can move it up one.</p>
      <p>
        <strong>Your photo</strong> is scored when you save it: its colors, how much of the sky is lit, what&apos;s in front,
        and its wow. That sets the starting level, and it doesn&apos;t change.
      </p>
      <p>
        <strong>Your story</strong> moves it up one level when it says why the sunset mattered: a milestone, rare time
        together, a special place, or someone remembered. Just having people in the photo doesn&apos;t count on its own.
        No story yet? Tap &ldquo;Was this a special moment?&rdquo;
      </p>
      <p>
        <strong>Once in a lifetime?</strong> You can say so yourself when you tell what made it special.
      </p>
      <p className="text-caption text-ink-muted">Levels are just for you. Nothing your friends do changes them.</p>
      <button type="button" onClick={onClose} className={buttonClass("action", "w-full")}>
        Done
      </button>
    </BottomSheet>
  );
}

/** Score details, when the app found the moment: the yearly reminder, then Yes, it was · Not this one. */
export function OnceSheet({
  line,
  busy,
  onYes,
  onClose,
}: {
  line: string;
  busy: boolean;
  onYes: () => void;
  onClose: () => void;
}) {
  useEscape(onClose);
  return (
    <BottomSheet labelledBy="once-title">
      <SheetHeader id="once-title" title="It was once in a lifetime" onClose={onClose} />
      <p className="text-ink-muted">{line}</p>
      <button type="button" disabled={busy} onClick={onYes} className={buttonClass("action", "w-full")}>
        Yes, it was
      </button>
      <button type="button" onClick={onClose} className="mx-auto inline-flex min-h-12 items-center text-label underline">
        Not this one
      </button>
    </BottomSheet>
  );
}
