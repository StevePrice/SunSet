"use server";

import { revalidatePath } from "next/cache";
import { track } from "@/lib/analytics";
import { getCurrentUser } from "@/lib/auth";
import { withDrizzle } from "@/lib/db";
import { isInviteSource } from "@/lib/invite-message";
import { closeInviteCard } from "@/lib/invites";

/** The share menu opened with an invite (PRD 6.12d). From the one-time card, that also closes it. */
export async function inviteSharedAction(where: unknown): Promise<void> {
  const user = await getCurrentUser();
  if (!user || !isInviteSource(where)) return;
  if (where === "card") await withDrizzle((db) => closeInviteCard(db, user.id));
  await track("invite_shared", user.id, { where });
}

/** The × on the one-time card: it never comes back. */
export async function dismissInviteCardAction(): Promise<void> {
  const user = await getCurrentUser();
  if (!user) return;
  const closed = await withDrizzle((db) => closeInviteCard(db, user.id));
  if (closed) await track("invite_card_dismissed", user.id);
  revalidatePath("/journal/[id]/afterglow", "page");
}
