import Link from "next/link";
import { redirect } from "next/navigation";
import { AppHeader } from "@/components/app-nav";
import { BottomBar } from "@/components/bottom-bar";
import { PhotoCard } from "@/components/photo-card";
import { getCurrentUser } from "@/lib/auth";
import { withDrizzle } from "@/lib/db";
import { formatTakenAt } from "@/lib/format";
import { listSentToYou } from "@/lib/sent-backs";

export const metadata = { title: "Sent to you · Sunset Soul" };

// Sent to you (Phase 4g, Build Spec 2.10, picture 36): every sunset friends sent back, newest first,
// including ones for a sunset the owner has since deleted. Owner only.
export default async function SentToYouPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  const sentBacks = await withDrizzle((db) => listSentToYou(db, user.id));
  const day = new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric" });

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-4 pt-4 pb-8">
      <AppHeader back={{ href: "/account", label: "You" }} />
      <header className="flex flex-col gap-1">
        <h1 className="font-serif text-title-1">Sent to you</h1>
        <p className="text-ink-muted">Sunsets friends have sent back to you, newest first. Only you can see them.</p>
      </header>
      {sentBacks.length === 0 ? (
        <p className="text-ink-muted">When friends send you a sunset, it shows up here.</p>
      ) : (
        <ul aria-label="Sunsets sent to you" className="flex flex-col divide-y divide-divider">
          {sentBacks.map((s) => (
            <li key={s.id}>
              <Link href={`/account/sent-to-you/${s.id}`} className="flex items-start gap-4 py-4 hover:bg-surface-sunken">
                <PhotoCard src={`/api/sent-backs/${s.id}/thumb`} alt="" square corners="sm" className="w-20 shrink-0" />
                <span className="flex min-w-0 flex-col gap-1">
                  <span className="flex flex-wrap items-center gap-x-2 text-label font-bold">
                    {s.name}
                    {s.isNew && <span className="rounded-ss-pill bg-reaction-selected px-2 text-caption text-on-reaction">New</span>}
                  </span>
                  <span className="text-caption text-ink-muted">
                    {day.format(s.sentAt)} ·{" "}
                    {s.entry
                      ? `for ${s.entry.title ?? formatTakenAt(s.entry.takenAt, s.entry.timeZone ?? undefined)}`
                      : "for a sunset you deleted"}
                  </span>
                  {s.storyText && <span className="ss-story line-clamp-2 text-ink-story">{s.storyText}</span>}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <BottomBar current="you" />
    </main>
  );
}
