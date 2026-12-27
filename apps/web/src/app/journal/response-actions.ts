"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { track } from "@/lib/analytics";
import { getCurrentUser } from "@/lib/auth";
import { withDrizzle } from "@/lib/db";
import { getResponseEmailSettings, setResponseEmails } from "@/lib/response-emails";
import { closeEntryResponseCard } from "@/lib/responses";
import { closeSetReplyCard } from "@/lib/share-sets";
import { closeExploreReactionCard } from "@/lib/explore";

// Knowing when someone responds (MVP PRD 6.9b): the Journal cards' ×, and the email question
// after the first share (K7).

export type CardTarget = { entryId: string } | { setId: string } | { postId: string };

/** × on a Journal card. The "New reaction" tag stays until the sunset is opened. */
export async function closeResponseCardAction(target: CardTarget): Promise<void> {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  await withDrizzle((db) =>
    "entryId" in target
      ? closeEntryResponseCard(db, user.id, target.entryId)
      : "postId" in target
        ? closeExploreReactionCard(db, user.id, target.postId)
        : closeSetReplyCard(db, user.id, target.setId),
  );
  await track("response_card_closed", user.id, { set: "setId" in target, explore: "postId" in target });
  revalidatePath("/journal");
}

/** Whether to ask "Want an email when someone responds?" now: only until it's answered. */
export async function responseEmailQuestionDueAction(): Promise<boolean> {
  const user = await getCurrentUser();
  if (!user) return false;
  const settings = await withDrizzle((db) => getResponseEmailSettings(db, user.id));
  return settings !== null && !settings.asked;
}

/** Yes, please or No, thanks (K7). */
export async function answerResponseEmailAction(yes: boolean): Promise<void> {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  await withDrizzle((db) => setResponseEmails(db, user.id, yes));
  await track("response_email_answered", user.id, { yes, where: "after_share" });
  revalidatePath("/account");
}
