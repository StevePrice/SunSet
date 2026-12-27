"use server";

import { revalidatePath } from "next/cache";
import { track } from "@/lib/analytics";
import { getCurrentUser } from "@/lib/auth";
import { withDrizzle } from "@/lib/db";
import { blockPoster, REPORT_REASONS, reportPost, setExploreReaction, type ReportReason } from "@/lib/explore";
import { canSeeExplore } from "@/lib/explore-access";
import { REACTION_KINDS, type ReactionCounts, type ReactionKind } from "@/lib/reaction-input";

/** A tap on a reaction on Explore (K2): it counts at once, with no Send. Null if it can't. */
export async function exploreReactAction(
  postId: string,
  kind: ReactionKind,
  on: boolean,
): Promise<{ counts: ReactionCounts; mine: ReactionKind[] } | null> {
  const user = await getCurrentUser();
  if (!user || typeof postId !== "string" || !(REACTION_KINDS as readonly string[]).includes(kind) || typeof on !== "boolean") return null;
  const result = await withDrizzle(async (db) => ((await canSeeExplore(db, user.id)) ? setExploreReaction(db, user.id, postId, kind, on) : null));
  if (result && on) await track("explore_reaction_given", user.id, { kind });
  return result;
}

/** Report this sunset (K14). It's hidden from you at once. */
export async function reportAction(postId: string, reason: ReportReason): Promise<boolean> {
  const user = await getCurrentUser();
  if (!user || typeof postId !== "string" || !(REPORT_REASONS as readonly string[]).includes(reason)) return false;
  const reported = await withDrizzle(async (db) => (await canSeeExplore(db, user.id)) && reportPost(db, user.id, postId, reason));
  if (reported) await track("explore_reported", user.id, { reason });
  revalidatePath("/explore");
  return reported;
}

/** Block the person who posted it (K13, or "Block Maria too" after a report, K15). */
export async function blockAction(postId: string, where: "menu" | "after_report"): Promise<boolean> {
  const user = await getCurrentUser();
  if (!user || typeof postId !== "string") return false;
  const blocked = await withDrizzle(async (db) => (await canSeeExplore(db, user.id)) && blockPoster(db, user.id, postId));
  if (blocked) await track("explore_blocked", user.id, { where: where === "after_report" ? "after_report" : "menu" });
  revalidatePath("/explore");
  return blocked;
}
