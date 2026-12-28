import { CheckIcon, ReactionIcon } from "@/components/reaction-icons";
import type { ReactionKind } from "@/lib/reaction-input";

// A reaction button on the Share Page (PRD 6.9a, decided November 28, 2026): four in one row, each
// with the emoji on top (December 26, 2026) and the word and count underneath. A tapped chip fills with
// reaction-selected (a fill only) with its border and on-reaction text, and a checkmark beside the
// count, so the choice never relies on colour alone. Tap again to undo. Long words wrap.
export function ReactionChip({
  kind,
  label,
  count,
  selected,
  animate = false,
  disabled,
  onClick,
}: {
  kind: ReactionKind;
  label: string;
  /** Left out where there's no count to show (the owner's own reactions to a sunset sent back). */
  count?: number;
  selected: boolean;
  animate?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      disabled={disabled}
      onClick={onClick}
      className={`flex min-h-24 w-full min-w-0 flex-col items-center justify-start gap-1 rounded-ss-lg border-[1.5px] px-1 py-3 text-center text-caption font-bold disabled:opacity-60 ${
        selected
          ? "border-reaction-selected-border bg-reaction-selected text-on-reaction"
          : "border-border-subtle bg-surface-raised text-ink"
      }`}
    >
      <ReactionIcon kind={kind} animate={animate} />
      <span className="leading-tight">{label}</span>
      <span className={`flex items-center gap-1 tabular-nums ${selected ? "" : "font-normal"}`}>
        {count !== undefined && <span aria-label={`, ${count} so far`}>{count}</span>}
        {selected && <CheckIcon />}
      </span>
    </button>
  );
}
