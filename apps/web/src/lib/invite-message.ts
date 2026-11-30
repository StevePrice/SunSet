// Inviting friends to start their own sunset Journal (PRD 6.12d): the ready-made message and its
// link. No database code here: the Invite a friend card uses it in the browser.

/** Where an invite was sent from (the `where` property on `invite_shared`). */
export type InviteSource = "you_screen" | "card";

export function isInviteSource(value: unknown): value is InviteSource {
  return value === "you_screen" || value === "card";
}

/** The message the phone's share menu opens with. The person can edit it before sending. */
export function inviteMessage(link: string): string {
  return `I keep my sunsets and the stories behind them in Sunset Soul. Start your own sunset Journal: ${link}`;
}

/** The link in an invite: /invite remembers where the sign-up came from, then opens sign-up. */
export function inviteLink(siteUrl: string): string {
  return `${siteUrl.replace(/\/+$/, "")}/invite`;
}
