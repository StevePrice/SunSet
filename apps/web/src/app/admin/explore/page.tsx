/* eslint-disable @next/next/no-img-element -- photos are private and served by /api/admin/photos. */
import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { withDrizzle } from "@/lib/db";
import { listForReview, oldChildHolds, type HoldReason, type ReportReason } from "@/lib/explore";
import { LocalDate } from "@/components/local-date";
import { RecheckButton } from "./recheck-button";
import { ReviewButtons } from "./review-buttons";

const REPORT_WORDS: Record<ReportReason, string> = {
  child: "It shows a child",
  unkind: "It's unkind or upsetting",
  not_sunset: "It isn't a sunset or sunrise",
  not_theirs: "It's someone else's photo",
  other: "Something else",
};

const HOLD_WORDS: Record<HoldReason, string> = {
  child: "AI: it may show a child",
  not_sunset: "AI: not a sunset or sunrise",
  unsafe: "AI: may not be safe to show",
  unchecked: "Couldn't be checked",
};

// Explore reports and "look again" requests (MVP PRD 6.14): a plain list, oldest first, for
// Louise and Steve to check within a day. Keep or Hide; both are logged.
export default async function AdminExplorePage() {
  await requireAdmin();
  const [items, oldHolds] = await withDrizzle((db) => Promise.all([listForReview(db), oldChildHolds(db)]));
  return (
    <main className="flex flex-col gap-5">
      <h1 className="text-title-2 font-semibold">
        Explore reports <span className="text-ink-muted">· {items.length} waiting</span>
      </h1>
      {oldHolds.length > 0 && <RecheckButton waiting={oldHolds.length} />}
      {items.length === 0 ? (
        <p className="text-ink-muted">Nothing waiting. Reports and requests to look again show here.</p>
      ) : (
        <ul className="flex flex-col gap-4">
          {items.map((item) => (
            <li key={item.postId} className="flex flex-wrap gap-4 rounded-ss-lg bg-surface-raised p-4">
              <img src={`/api/admin/photos/${item.entryId}/thumb`} alt="" width={120} height={120} className="size-30 rounded-ss-sm object-cover" />
              <div className="flex min-w-60 flex-1 flex-col gap-1 text-caption">
                <Link href={`/admin/entries/${item.entryId}`} className="text-label font-bold underline">
                  {item.title ?? "Untitled sunset"}
                </Link>
                <span>
                  {item.ownerName.trim() || item.ownerEmail} · {item.ownerEmail}
                </span>
                <span className="text-ink-muted">
                  Waiting since <LocalDate iso={item.since.toISOString()} /> ·{" "}
                  {item.status === "live" ? "on Explore" : item.status === "held" ? "held back" : "hidden"}
                </span>
                {item.status === "held" && item.holdReason && (
                  <span>
                    Held back: {HOLD_WORDS[item.holdReason]}. The owner asked us to look again.
                  </span>
                )}
                {item.reports.length > 0 && (
                  <span>
                    {item.reports.length} {item.reports.length === 1 ? "report" : "reports"}:{" "}
                    {item.reports.map((r) => REPORT_WORDS[r.reason] ?? r.reason).join("; ")}
                  </span>
                )}
              </div>
              <ReviewButtons postId={item.postId} held={item.status === "held"} />
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
