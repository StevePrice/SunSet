import { Logo } from "@/components/logo";
import { TurnOffForm } from "./turn-off-form";

export const metadata = { title: "Turn off these emails · Sunset Soul", robots: { index: false } };

// "Turn off these emails" in a response email (MVP PRD 6.9b, K8). Works without signing in: the
// link is signed for the one account it was sent to (signed-links.ts).
export default async function EmailsOffPage(props: PageProps<"/emails/off">) {
  const params = await props.searchParams;
  const userId = typeof params.u === "string" ? params.u : "";
  const signature = typeof params.s === "string" ? params.s : "";
  // ?k=friends: the friend emails (Phase 4g, Build Spec 1.5).
  const kind = params.k === "friends" ? "friends" : "responses";
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col gap-6 px-4 pt-10 pb-8">
      <Logo width={135} />
      <h1 className="font-serif text-display">
        {kind === "friends" ? "Turn off the email when a friend starts a Journal?" : "Turn off the email when someone responds?"}
      </h1>
      <TurnOffForm userId={userId} signature={signature} kind={kind} />
    </main>
  );
}
