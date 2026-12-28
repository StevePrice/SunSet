import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { anonymous, isBot, shareFacts, track } from "@/lib/analytics";
import { withDrizzle } from "@/lib/db";
import { parseVisitorId, VISITOR_COOKIE } from "@/lib/reaction-input";
import { getPublicReactions } from "@/lib/reactions";
import { canSendBack } from "@/lib/sent-backs";
import { getPublicShare, getRecipient, parseRecipientToken } from "@/lib/shares";
import { SendForm } from "./send-form";

// Send Louise a sunset (Build Spec 2.2 and 2.3, pictures 28 and 29): a friend's own sunset and the
// story behind it, for the owner only. Keeps ?r= on personal links, so the name is known.
export const metadata: Metadata = { title: "Send a sunset · Sunset Soul", robots: { index: false } };

export default async function SendSunsetPage(props: PageProps<"/s/[id]/send">) {
  const { id } = await props.params;
  const token = parseRecipientToken((await props.searchParams).r);
  const visitorId = parseVisitorId((await cookies()).get(VISITOR_COOKIE)?.value);
  const loaded = await withDrizzle(async (db) => {
    const share = await getPublicShare(db, id);
    if (!share) return null;
    const [recipient, reactions, canSend] = await Promise.all([getRecipient(db, id, token), getPublicReactions(db, id, visitorId), canSendBack(db, visitorId)]);
    return { share, recipient, reactions, canSend };
  });
  if (!loaded) notFound();
  const { share, recipient, reactions, canSend } = loaded;
  const query = recipient && token ? `?r=${token}` : "";
  const owner = share.ownerName ?? "them";

  if (!isBot((await headers()).get("user-agent"))) {
    const facts = await withDrizzle((db) => shareFacts(db, id));
    const { distinctId, properties } = anonymous({ ...facts, personal: recipient !== null });
    await track("send_back_started", visitorId ?? distinctId, properties);
  }

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-5 px-4 py-8">
      <Link href={`/s/${id}${query}`} className="inline-flex min-h-12 items-center gap-1 self-start text-label underline">
        <span aria-hidden="true">‹</span> {share.ownerName ? `${share.ownerName}'s` : "Back to the"} {share.skyMoment}
      </Link>
      <SendForm
        shareId={id}
        backHref={`/s/${id}${query}`}
        backLabel={`Back to ${share.ownerName ? `${share.ownerName}'s` : "the"} ${share.skyMoment}`}
        ownerName={share.ownerName}
        owner={owner}
        knownName={reactions?.name ?? recipient?.name ?? null}
        recipientToken={recipient ? token : null}
        limited={!canSend}
      />
    </main>
  );
}
