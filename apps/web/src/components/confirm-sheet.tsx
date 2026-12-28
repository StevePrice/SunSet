"use client";

import { useEffect, useId, useState, useTransition, type ReactNode } from "react";
import { BottomSheet } from "@/components/bottom-sheet";
import { Button } from "@/components/button";
import { noticeClass } from "@/components/styles";

// "Are you sure?" as a bottom sheet (Beta fixes M1, M2, issue #94). It replaces the browser's
// confirm(), which Safari on iPhone can silence: it then returns false, and the button did nothing.

/** What a step may return: an error to show, or nothing when it worked. */
type Outcome = { error?: string } | void | unknown;

const FAILED = "That didn't work. Check your connection and try again.";

function TrashIcon() {
  return (
    <span aria-hidden className="inline-flex size-14 items-center justify-center rounded-full bg-surface-sunken text-ink">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
      </svg>
    </span>
  );
}

function ChevronIcon() {
  return (
    <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="m9 6 6 6-6 6" />
    </svg>
  );
}

/** Runs a step, keeping the sheet open with a message if it fails. */
function useStep() {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const run = (step: () => Promise<Outcome>, onDone: () => void) => {
    setError(null);
    start(async () => {
      let outcome: Outcome;
      try {
        outcome = await step();
      } catch {
        setError(FAILED);
        return;
      }
      const message = outcome && typeof outcome === "object" && "error" in outcome ? (outcome as { error?: unknown }).error : null;
      if (typeof message === "string" && message) setError(message);
      else onDone();
    });
  };
  return { pending, error, run };
}

function useEscape(onClose: () => void, pending: boolean) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !pending && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, pending]);
}

function Frame({ id, title, icon, children }: { id: string; title: string; icon: boolean; children: ReactNode }) {
  return (
    <BottomSheet labelledBy={id}>
      {icon && <TrashIcon />}
      <h2 id={id} className="font-serif text-title-1">
        {title}
      </h2>
      {children}
    </BottomSheet>
  );
}

function ErrorNotice({ error }: { error: string | null }) {
  return (
    error && (
      <p role="alert" className={noticeClass}>
        {error}
      </p>
    )
  );
}

/**
 * One "Are you sure?" sheet: a title, what will happen, the action and a way out. `onConfirm` runs
 * the change; when it works the sheet calls `onDone` (or `onClose`), and when it fails it stays
 * open with a message.
 */
export function ConfirmSheet({
  title,
  children,
  confirmLabel,
  pendingLabel,
  cancelLabel,
  icon = true,
  onConfirm,
  onClose,
  onDone = onClose,
}: {
  title: string;
  children: ReactNode;
  confirmLabel: string;
  pendingLabel?: string;
  cancelLabel: string;
  /** The trash can, for deletes. */
  icon?: boolean;
  onConfirm: () => Promise<Outcome>;
  onClose: () => void;
  onDone?: () => void;
}) {
  const id = useId();
  const { pending, error, run } = useStep();
  useEscape(onClose, pending);
  return (
    <Frame id={id} title={title} icon={icon}>
      {children}
      <ErrorNotice error={error} />
      <div className="flex flex-col gap-3">
        <Button variant="action" className="w-full" disabled={pending} onClick={() => run(onConfirm, onDone)}>
          {pending ? (pendingLabel ?? confirmLabel) : confirmLabel}
        </Button>
        <Button className="w-full" disabled={pending} onClick={onClose} autoFocus>
          {cancelLabel}
        </Button>
      </div>
    </Frame>
  );
}

export type Choice = { label: string; hint: string; onChoose: () => Promise<Outcome>; onDone: () => void };

/** The same sheet with more than one way to go ahead (M2, Delete your recording?). */
export function ChoiceSheet({
  title,
  children,
  choices,
  cancelLabel = "Cancel",
  onClose,
}: {
  title: string;
  children: ReactNode;
  choices: Choice[];
  cancelLabel?: string;
  onClose: () => void;
}) {
  const id = useId();
  const [picked, setPicked] = useState(0);
  const { pending, error, run } = useStep();
  useEscape(onClose, pending);
  return (
    <Frame id={id} title={title} icon>
      {children}
      <ErrorNotice error={error} />
      <div className="flex flex-col gap-3">
        {choices.map((choice, i) => (
          <button
            key={choice.label}
            type="button"
            disabled={pending}
            onClick={() => {
              setPicked(i);
              run(choice.onChoose, choice.onDone);
            }}
            className="flex min-h-13 w-full items-center gap-3 rounded-ss-md border border-border-subtle px-5 py-3 text-left disabled:opacity-50"
          >
            <span className="flex flex-1 flex-col">
              <span className="text-label font-bold">{pending && picked === i ? "Deleting…" : choice.label}</span>
              <span className="text-caption text-ink-muted">{choice.hint}</span>
            </span>
            <ChevronIcon />
          </button>
        ))}
      </div>
      <Button className="mt-2 w-full" disabled={pending} onClick={onClose} autoFocus>
        {cancelLabel}
      </Button>
    </Frame>
  );
}
