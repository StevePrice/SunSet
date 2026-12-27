import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { withDrizzle } from "@/lib/db";
import { getExplorePost } from "@/lib/explore";
import { canSeeExplore } from "@/lib/explore-access";
import { ReportForm } from "./report-form";

export const metadata = { title: "Report this sunset · Sunset Soul" };

// Report this sunset (MVP PRD 6.14, K14), then thank you (K15). Not for your own sunset.
export default async function ReportPage(props: PageProps<"/explore/[id]/report">) {
  const { id } = await props.params;
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  const post = await withDrizzle(async (db) => ((await canSeeExplore(db, user.id)) ? getExplorePost(db, user.id, id) : null));
  if (!post || post.own) notFound();
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 pt-2 pb-8">
      <ReportForm postId={post.id} owner={post.firstName} />
    </main>
  );
}
