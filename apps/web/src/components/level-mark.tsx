// The rarity level mark, "Sunrise rays" (design system; Rarity Levels PRD 5): a half sun on a straight
// horizon with 2, 3 or 4 thick, rounded rays for Special, Extraordinary and Once in a Lifetime.
// Always onScore (navy) on a score (apricot) fill. Everyday has no mark anywhere.
import { LEVEL_NAMES, raysFor, type Level } from "@sunset/scoring";

// Ray angles in degrees from straight up, negative to the left.
const RAYS: Record<2 | 3 | 4, number[]> = {
  2: [-45, 45],
  3: [-55, 0, 55],
  4: [-70, -25, 25, 70],
};

export function RaysMark({ level, size = 20, animate = false }: { level: Level; size?: number; animate?: boolean }) {
  const rays = raysFor(level);
  if (!rays) return null;
  const cx = 16;
  const cy = 19;
  return (
    <svg aria-hidden width={size} height={(size * 24) / 32} viewBox="0 0 32 24" fill="none" className="shrink-0">
      <path d={`M${cx - 6.5} ${cy} A6.5 6.5 0 0 1 ${cx + 6.5} ${cy} Z`} fill="currentColor" />
      <path d="M3.5 21.5h25" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" />
      {RAYS[rays].map((angle, i) => {
        const rad = (angle * Math.PI) / 180;
        const [x1, y1] = [cx + 9 * Math.sin(rad), cy - 9 * Math.cos(rad)];
        const [x2, y2] = [cx + 13.5 * Math.sin(rad), cy - 13.5 * Math.cos(rad)];
        return (
          <path
            key={angle}
            d={`M${x1.toFixed(2)} ${y1.toFixed(2)}L${x2.toFixed(2)} ${y2.toFixed(2)}`}
            stroke="currentColor"
            strokeWidth={2.8}
            strokeLinecap="round"
            pathLength={1}
            className={animate ? "ss-ray-draw" : undefined}
            style={animate ? { animationDelay: `${250 + i * 220}ms` } : undefined}
          />
        );
      })}
    </svg>
  );
}

const sizes = {
  sm: { pill: "gap-1.5 px-2.5 py-0.5 text-caption", mark: 18 },
  md: { pill: "gap-2 px-4 py-1.5 text-label", mark: 24 },
  lg: { pill: "gap-3 px-6 py-2.5 text-title-3", mark: 34 },
} as const;

/** The level pill: the mark and the level word. Nothing for Everyday. */
export function LevelBadge({
  level,
  size = "md",
  animate = false,
  className = "",
}: {
  level: Level;
  size?: keyof typeof sizes;
  animate?: boolean;
  className?: string;
}) {
  if (level === 0) return null;
  const s = sizes[size];
  return (
    <span className={`inline-flex items-center rounded-ss-pill bg-score font-bold text-on-score ${s.pill} ${className}`}>
      <RaysMark level={level} size={s.mark} animate={animate} />
      {LEVEL_NAMES[level]}
    </span>
  );
}

/** The small round mark in the corner of Special-and-up photos (Journal, Photos view): 32pt, 8pt in. */
export function LevelDot({ level }: { level: Level }) {
  if (level === 0) return null;
  return (
    <span
      className="absolute bottom-2 left-2 inline-flex size-8 items-center justify-center rounded-full bg-score text-on-score"
      role="img"
      aria-label={LEVEL_NAMES[level]}
    >
      <RaysMark level={level} size={22} />
    </span>
  );
}
