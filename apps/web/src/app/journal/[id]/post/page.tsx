import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { withDrizzle } from "@/lib/db";
import { getEntry } from "@/lib/entries";
import { getOwnPost } from "@/lib/explore";
import { canSeeExplore } from "@/lib/explore-access";
import { PostFlow } from "./post-flow";

export const metadata = { title: "Before you post · Sunset Soul" };

// Post to Explore (MVP PRD 6.14, named in #97): Before you post (K3), then the people check (K11) or "This
// one can't be posted" (K12). A sunset held back opens straight on K12. Not for copies of a
// friend's sunset, and nothing to do here once it's live (Entry Detail has Remove from Explore).
export default async function PostPage(props: PageProps<"/journal/[id]/post">) {
  const { id } = await props.params;
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  const found = await withDrizzle(async (db) => {
    if (!(await canSeeExplore(db, user.id))) return null;
    const entry = await getEntry(db, user.id, id);
    return entry && !entry.copy ? { entry, post: await getOwnPost(db, user.id, id) } : null;
  });
  if (!found) notFound();
  const { entry, post } = found;
  if (post?.status === "live") redirect(`/journal/${id}`);

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 pt-2 pb-8">
      <PostFlow
        entryId={entry.id}
        preview={{
          firstName: user.name.trim().split(/\s+/)[0] ?? "",
          placeName: entry.placeName,
          title: entry.title,
          story: entry.story?.trim() || null,
          photoWidth: entry.photoWidth,
          photoHeight: entry.photoHeight,
        }}
        held={
          post?.status === "held" && post.holdReason
            ? { reason: post.holdReason, asked: post.lookAgainAt !== null }
            : post?.status === "hidden"
              ? { reason: "hidden", asked: false }
              : null
        }
      />
    </main>
  );
}
