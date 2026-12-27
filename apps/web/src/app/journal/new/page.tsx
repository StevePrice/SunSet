import { redirect } from "next/navigation";
import { track } from "@/lib/analytics";
import { getCurrentUser } from "@/lib/auth";
import { NewEntryForm } from "./new-entry-form";

export const metadata = { title: "New sunset · Sunset Soul" };

// New sunset (Build Spec 3.5): Cancel at top left, no header button and no bottom bar.
export default async function NewEntryPage(props: PageProps<"/journal/new">) {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  // New sunset from Explore's end, or under an opened sunset (MVP PRD 6.14, K2 and K10).
  if ((await props.searchParams).from === "explore") await track("explore_new_sunset_started", user.id);
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 pt-2 pb-8">
      <NewEntryForm />
    </main>
  );
}
