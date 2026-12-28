import { notFound, redirect } from "next/navigation";
import { track } from "@/lib/analytics";
import { getCurrentUser } from "@/lib/auth";
import { withDrizzle } from "@/lib/db";
import { EXPLORE_PAGE_SIZE, getExplorePost, parseShow } from "@/lib/explore";
import { canSeeExplore } from "@/lib/explore-access";
import { AppHeader, BackLink } from "@/components/app-nav";
import { BottomBar } from "@/components/bottom-bar";
import { NewSunsetPrompt, reactionSummary } from "@/components/explore-card";
import { LocalDate } from "@/components/local-date";
import { PhotoCard } from "@/components/photo-card";
import { ExploreReactions } from "./explore-reactions";
import { PostMenu } from "./post-menu";

export const metadata = { title: "Explore · Sunset Soul" };

// One sunset, opened (MVP PRD 6.14, K2): the photo edge to edge, the title, first name and town,
// the date, the whole story (when it was posted with it), the reactions, and "What did your
// sunset look like this week?". Back returns to the same place in Explore.
export default async function ExplorePostPage(props: PageProps<"/explore/[id]">) {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  const [{ id }, params] = await Promise.all([props.params, props.searchParams]);
  const post = await withDrizzle(async (db) => ((await canSeeExplore(db, user.id)) ? getExplorePost(db, user.id, id) : null));
  if (!post) notFound();
  await track("explore_sunset_opened", user.id, { own: post.own, story: post.story !== null });
  const show = parseShow(params.show);
  const back = `/explore${show > EXPLORE_PAGE_SIZE ? `?show=${show}` : ""}#p-${post.id}`;

  return (
    <main className="flex w-full flex-1 flex-col pb-8">
      <div className="mx-auto w-full max-w-2xl px-4 pt-2 pb-2">
        {post.own ? (
          <AppHeader back={{ href: back, label: "Explore" }} />
        ) : (
          // The three dots take the place of New sunset (K2): it's under the story instead.
          <header className="flex items-center justify-between gap-3">
            <BackLink href={back} label="Explore" />
            <PostMenu postId={post.id} owner={post.firstName} />
          </header>
        )}
      </div>
      <PhotoCard src={`/api/explore/${post.id}/display`} alt={post.title ?? post.story ?? "A sunset on Explore"} width={post.photoWidth} height={post.photoHeight} bleed />
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 pt-5">
        <div className="flex flex-col gap-1">
          {post.title && <h1 className="font-serif text-title-2">{post.title}</h1>}
          <p>
            <span className="font-bold">{post.firstName}</span>
            {post.placeName && ` · ${post.placeName}`}
          </p>
          <p className="text-caption text-ink-muted">
            <LocalDate iso={post.takenAt.toISOString()} timeZone={post.timeZone} />
          </p>
        </div>
        {post.story && <p className="ss-story whitespace-pre-wrap text-ink-story">{post.story}</p>}

        <div className="border-t border-divider pt-6">
          {post.own ? (
            <section className="flex flex-col gap-1">
              <h2 className="font-serif text-title-3">Your sunset on Explore</h2>
              <p className="text-ink-muted">{reactionSummary(post.counts)}</p>
            </section>
          ) : (
            <ExploreReactions postId={post.id} owner={post.firstName} initialCounts={post.counts} initialMine={post.mine} />
          )}
        </div>

        <NewSunsetPrompt />
      </div>
      <BottomBar current="explore" />
    </main>
  );
}
