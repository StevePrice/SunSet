"use server";

import { track } from "@/lib/analytics";
import { getCurrentUser } from "@/lib/auth";
import { withDrizzle } from "@/lib/db";
import { setExploreReaction } from "@/lib/explore";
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
