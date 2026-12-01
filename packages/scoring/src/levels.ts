// Rarity levels (Rarity Levels PRD): the four scores' average sets the sky level; a meaningful
// moment moves it up one; the owner can call it Once in a Lifetime. Shared by the scorer (which
// sets the sky level once, at save) and the web app (which shows the level and applies moments).

/** 0 Everyday · 1 Special · 2 Extraordinary · 3 Once in a Lifetime. */
export type Level = 0 | 1 | 2 | 3;

export const EVERYDAY: Level = 0;
export const ONCE_IN_A_LIFETIME: Level = 3;

export const LEVEL_NAMES = ["Everyday", "Special", "Extraordinary", "Once in a Lifetime"] as const;

/**
 * Where the sky levels start: Special from 6.0, Extraordinary from 7.5, Once in a Lifetime from
 * 9.0 (PRD 3, starting guesses agreed November 29, 2026). The scorer reads LEVEL_CUTOFFS so they can
 * change without a rebuild; sunsets already saved keep their sky level.
 */
export const DEFAULT_CUTOFFS: readonly [number, number, number] = [6.0, 7.5, 9.0];

/** "6.0,7.5,9.0" → the three cut-offs, or the defaults if it isn't three rising numbers. */
export function parseCutoffs(value: string | undefined | null): readonly [number, number, number] {
  const parts = (value ?? "").split(",").map((p) => Number(p.trim()));
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return DEFAULT_CUTOFFS;
  const [a, b, c] = parts;
  return a < b && b < c ? [a, b, c] : DEFAULT_CUTOFFS;
}

/** The sky level for an average of the four scores. */
export function skyLevel(average: number, cutoffs: readonly [number, number, number] = DEFAULT_CUTOFFS): Level {
  if (average >= cutoffs[2]) return 3;
  if (average >= cutoffs[1]) return 2;
  if (average >= cutoffs[0]) return 1;
  return 0;
}

/** The level a person sees: the sky level, one up for a moment, or Once in a Lifetime if they called it. */
export function finalLevel(sky: Level, moment: boolean, calledByPerson: boolean): Level {
  if (calledByPerson) return ONCE_IN_A_LIFETIME;
  return Math.min(3, sky + (moment ? 1 : 0)) as Level;
}

export function isLevel(value: unknown): value is Level {
  return value === 0 || value === 1 || value === 2 || value === 3;
}

/** Rays on the Sunrise rays mark: none for Everyday, then 2, 3 and 4. */
export function raysFor(level: Level): 0 | 2 | 3 | 4 {
  return level === 0 ? 0 : ((level + 1) as 2 | 3 | 4);
}
