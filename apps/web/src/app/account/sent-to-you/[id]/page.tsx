import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AppHeader } from "@/components/app-nav";
import { BottomBar } from "@/components/bottom-bar";
import { SentBackPanel } from "@/components/sent-back-panel";
import { track } from "@/lib/analytics";
import { getCurrentUser } from "@/lib/auth";
import { withDrizzle } from "@/lib/db";
import { getSentBack, markSentBacksSeen } from "@/lib/sent-backs";

export const metadata = { title: "Sent to you · Sunset Soul" };

// One sunset a friend sent back (Phase 4g, Build Spec 2.9 and 2.10), opened from Sent to you, or
// from the Journal card and the email once the sunset it replied to is deleted.
export default async function SentBackPage(props: PageProps<"/account/sent-to-you/[id]">) {
  const { id } = await props.params;
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  const sentBack = await withDrizzle(async (db) => {
    const found = await getSentBack(db, user.id, id);
    if (found) await markSentBacksSeen(db, user.id, [found.id]);
    return found;
  });
  if (!sentBack) notFound();
  if (sentBack.isNew) await track("sent_to_you_opened", user.id, { replied_to_deleted: sentBack.entry === null });

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-4 pt-4 pb-8">
      <AppHeader back={{ href: "/account/sent-to-you", label: "Sent to you" }} />
      <SentBackPanel sentBack={sentBack} back="/account/sent-to-you" heading="h1" />
      {sentBack.entry ? (
        <Link href={`/journal/${sentBack.entry.id}`} className="inline-flex min-h-12 items-center self-start text-label underline">
          See the sunset it was for
        </Link>
      ) : (
        <p className="text-caption text-ink-muted">It was for a sunset you deleted.</p>
      )}
      <BottomBar current="you" />
    </main>
  );
}
