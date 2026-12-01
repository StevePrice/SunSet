export * from "./levels";
export * from "./pixels";
export * from "./scene";
export * from "./scores";

/** Bump when thresholds, prompts or models change; scores are stored per version. */
// v2.1 (Phase 4f): photos with people pass the sunset check, the Wow rules for people, and the
// hidden people check. Rarity levels added photo_clues to the same request without bumping: the
// four scores' rules are unchanged, and a bump would hide every saved score until re-scored.
export const SCORER_VERSION = "v2.1";
