import type { ReactionKind } from "@/lib/reaction-input";

// The words for "someone responded" (MVP PRD 6.9b, designs K6 and K8): the Journal card's headline,
// the email's subject, heading, extra line and button, and the tag on the sunset. Kept apart from
// the database so the wording is easy to test and to change.

/** One friend's new responses on one sunset (or set). A null name is a friend who gave none. */
export type Responder = { name: string | null; kinds: ReactionKind[]; added: boolean; noted: boolean };

/** What they responded to: one sunset, one sunrise, or a set of sunsets together. */
export type Thing = "sunset" | "sunrise" | "sunsets";

// The reaction a one-person headline names, when a friend chose several: the warmest first.
const PRIORITY: ReactionKind[] = ["love", "great", "wow", "hugs", "wish"];

// The emoji follow the reactions on the Share Page (6.9a).
const PHRASES: Record<ReactionKind, { words: (thing: Thing) => string; emoji: string }> = {
  love: { words: (thing) => `loved your ${thing}`, emoji: "❤️" },
  great: { words: (thing) => `said Great shot! to your ${thing}`, emoji: "👍" },
  wow: { words: (thing) => `said Wow! to your ${thing}`, emoji: "👏" },
  hugs: { words: () => "sent you hugs", emoji: "🤗" },
  // "Wish I was there" (or "I was there!" on personal links) doesn't read well about someone else.
  wish: { words: (thing) => `reacted to your ${thing}`, emoji: "🌅" },
};

const displayName = (r: Responder) => r.name ?? "A friend";

/**
 * "Steve loved your sunset" with ❤️ beside it (the email's subject leaves the emoji out); "Steve
 * and Maria responded to your sunset"; "3 people responded to your sunsets".
 */
export function noticeHeadline(responders: Responder[], thing: Thing): { text: string; emoji: string | null } {
  if (responders.length === 1) {
    const [one] = responders;
    const kind = PRIORITY.find((k) => one.kinds.includes(k));
    if (kind) return { text: `${displayName(one)} ${PHRASES[kind].words(thing)}`, emoji: PHRASES[kind].emoji };
    if (one.added) return { text: `${displayName(one)} added to your story`, emoji: null };
    return { text: `${displayName(one)} wrote back`, emoji: null };
  }
  if (responders.length === 2) return { text: `${displayName(responders[0])} and ${displayName(responders[1])} responded to your ${thing}`, emoji: null };
  return { text: `${responders.length} people responded to your ${thing}`, emoji: null };
}

/** The email's line under the title, for one friend who reacted and also wrote: "Steve also added to the story." */
export function alsoLine(responders: Responder[]): string | null {
  if (responders.length !== 1) return null;
  const [one] = responders;
  if (!one.kinds.length) return null;
  if (one.added) return `${displayName(one)} also added to the story.`;
  if (one.noted) return `${displayName(one)} also wrote back.`;
  return null;
}

/** The email's button: "See what Steve sent", or "See what they sent" for more than one friend. */
export function seeWhatSent(responders: Responder[]): string {
  if (responders.length === 1) return `See what ${responders[0].name ?? "your friend"} sent`;
  return "See what they sent";
}

/** The tag on the sunset in the Journal until it's opened: "New reaction", or "New reply" for words only. */
export function newTag(responders: Responder[]): string {
  return responders.some((r) => r.kinds.length > 0) ? "New reaction" : "New reply";
}

/** The Journal card for reactions from Explore (PRD 6.14): "3 people on Explore reacted". Never who. */
export function exploreHeadline(people: number): string {
  return `${people === 1 ? "1 person" : `${people} people`} on Explore reacted`;
}
