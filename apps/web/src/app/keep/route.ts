import { getCloudflareContext } from "@opennextjs/cloudflare";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { track } from "@/lib/analytics";
import { getCurrentUser } from "@/lib/auth";
import { withDrizzle } from "@/lib/db";
import { KEEP_COOKIE } from "@/lib/keep-cookie";
import { requestScore } from "@/lib/scores";
import { keepSentBack } from "@/lib/sent-backs";
import { parseKeepCookie } from "@/lib/signed-links";

// Keeping it (Phase 4g, Build Spec 1.4): where the Journal sends a signed-in friend with a keep
// cookie (after sign-up and Welcome), or Save it to my Journal sends someone already signed in. The
// sunset they sent becomes their own entry, scored like any new sunset, and the cookie goes.
export async function GET() {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  if (!user.name.trim()) redirect("/welcome");
  const cookieStore = await cookies();
  const { env, ctx } = await getCloudflareContext({ async: true });
  const id = await parseKeepCookie(env.BETTER_AUTH_SECRET, cookieStore.get(KEEP_COOKIE)?.value);
  cookieStore.delete(KEEP_COOKIE);
  if (!id) redirect("/journal");
  const entryId = await withDrizzle((db) => keepSentBack(db, env.PHOTOS, user.id, id));
  if (!entryId) redirect("/journal");
  ctx.waitUntil(
    withDrizzle((db) => requestScore(db, env.SCORING, user.id, entryId)).catch((error) => console.error(`Couldn't queue scoring for ${entryId}:`, error)),
  );
  await track("send_back_saved", user.id, { entry_id: entryId });
  redirect(`/journal/${entryId}`);
}
