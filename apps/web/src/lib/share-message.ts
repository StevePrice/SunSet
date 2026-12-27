// What Share sends with the link (PRD 6.6, decided December 26, 2026): the link and a short
// message, no picture. The same words for sunrises; the sender's name comes from their phone.
export function shareMessage(hasStory: boolean): string {
  return hasStory
    ? "I wanted to share this with you. Tap to read the story and respond:"
    : "I wanted to share this with you. Tap to respond:";
}

/**
 * Whether the Share Page will show a story: the owner's own, or for a friend's copy shared on
 * without one, the story it came with ("Louise's story").
 */
export function entryHasStory(entry: { story: string | null; copy: { sharedStory: string | null } | null }): boolean {
  return Boolean(entry.story?.trim() || entry.copy?.sharedStory?.trim());
}
