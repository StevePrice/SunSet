import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { track } from "@/lib/analytics";
import { getCurrentUser } from "@/lib/auth";
import { withDrizzle } from "@/lib/db";
import { EXPLORE_PAGE_SIZE, listExplore, parseShow, type ExploreListItem } from "@/lib/explore";
import { canSeeExplore } from "@/lib/explore-access";
import { AppHeader } from "@/components/app-nav";
import { BottomBar } from "@/components/bottom-bar";
import { buttonClass } from "@/components/button";
import { ExplorePhoto, ExploreWords, NewSunsetPrompt } from "@/components/explore-card";
import { ExploreReactionRow } from "@/components/explore-reaction-row";
import { noticeClass } from "@/components/styles";

export const metadata = { title: "Explore · Sunset Soul" };

// Explore (MVP PRD 6.14, designs K1 and K10): sunsets people chose to post, newest first, ten at a
// time with Show more sunsets, and an end. Only for people signed in.
export default async function ExplorePage(props: PageProps<"/explore">) {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  const params = await props.searchParams;
  const show = parseShow(params.show);
  const found = await withDrizzle(async (db) => ((await canSeeExplore(db, user.id)) ? listExplore(db, user.id, show) : null));
  if (!found) notFound();
  const { items, more } = found;
  await track(show > EXPLORE_PAGE_SIZE ? "explore_show_more" : "explore_opened", user.id, { shown: items.length });
  const href = (id: string) => `/explore/${id}${show > EXPLORE_PAGE_SIZE ? `?show=${show}` : ""}`;
  // A fresh row when the page brings new counts (after Back from an opened sunset, say).
  const reactionKey = (item: ExploreListItem) => `${item.id}:${item.mine.join()}:${JSON.stringify(item.counts)}`;

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-4 pt-4 pb-8">
      <AppHeader />
      <div className="flex flex-col gap-2">
        <h1 className="font-serif text-title-1">Explore</h1>
        <p>Sunsets people chose to post, and the stories behind them.</p>
      </div>
      {params.blocked === "1" && (
        <p role="status" className={noticeClass}>
          Done. You won&apos;t see each other&apos;s sunsets on Explore.
        </p>
      )}

      {items.length > 0 && (
        <ul className="flex flex-col gap-10">
          {items.map((item) => (
            // Each sunset's anchor, so Back from it returns to the same place in the list.
            <li key={item.id} id={`p-${item.id}`} className="scroll-mt-4">
              {/* The photo and the words open the sunset; the reactions between them count at once (#99, M7). */}
              <div className="flex flex-col gap-1">
                <Link href={href(item.id)} tabIndex={-1} aria-hidden>
                  <ExplorePhoto item={item} photoSrc={`/api/explore/${item.id}/display`} />
                </Link>
                <ExploreReactionRow key={reactionKey(item)} postId={item.id} initialCounts={item.counts} initialMine={item.mine} own={item.own} />
                <Link href={href(item.id)} className="flex flex-col gap-2">
                  <ExploreWords item={item} />
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}

      {more ? (
        <Link href={`/explore?show=${show + EXPLORE_PAGE_SIZE}`} scroll={false} className={buttonClass("secondary", "w-full")}>
          Show more sunsets
        </Link>
      ) : items.length > 0 ? (
        <NewSunsetPrompt heading="You've seen them all" />
      ) : (
        <NewSunsetPrompt heading="No sunsets here yet" />
      )}

      <BottomBar current="explore" />
    </main>
  );
}
