import type { ReactionKind } from "@/lib/reaction-input";

// The emoji above the reaction words (PRD 6.9a, decided December 26, 2026, replacing the brand line
// icons and the "no emoji" rule for reactions). The phone's own emoji, so they look a little
// different on iPhone and Android; the words beside them carry the meaning. The reaction kinds
// stored don't change, so past reactions carry over.
// Beta fix #99: 👍 Great shot! is new, Wow! is 👏 (was 😮), and 🌅 stays only beside the Wish I
// was there reactions friends already sent.
export const REACTION_EMOJI: Record<ReactionKind, string> = {
  great: "👍",
  love: "❤️",
  wow: "👏",
  hugs: "🤗",
  wish: "🌅",
};

/**
 * The emoji for a reaction, decorative (the word beside it is the label). `animate` gives it one
 * small pop, for the reaction just tapped (globals.css, skipped under reduced motion).
 */
export function ReactionIcon({
  kind,
  size = 28,
  animate = false,
  className = "",
}: {
  kind: ReactionKind;
  size?: number;
  animate?: boolean;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      style={{ fontSize: size, lineHeight: 1 }}
      className={`inline-block shrink-0 ${animate ? "ss-anim-pop" : ""} ${className}`}
    >
      {REACTION_EMOJI[kind]}
    </span>
  );
}

/** The checkmark beside a tapped reaction's count, so the choice never relies on colour alone. */
export function CheckIcon({ size = 18 }: { size?: number }) {
  return (
    <svg aria-hidden focusable="false" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}
