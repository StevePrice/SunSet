import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { AppHeader } from "@/components/app-nav";
import { BottomBar } from "@/components/bottom-bar";
import { InviteCard } from "@/components/invite-card";
import { checkAdmin } from "@/lib/admin";
import { getCurrentUser } from "@/lib/auth";
import { withDrizzle } from "@/lib/db";
import { inviteLink } from "@/lib/invite-message";
import { getResponseEmailSettings } from "@/lib/response-emails";
import { getFriendEmails } from "@/lib/friend-notices";
import { getStorySettings } from "@/lib/settings";
import { countRecordings } from "@/lib/story/clips";
import { reviewCount } from "@/lib/explore";
import { newSentBackCount } from "@/lib/sent-backs";
import { AboutAndHelp, AdminRow, SentToYouRow } from "./about-and-help";
import { FirstNameForm } from "./first-name-form";
import { YourData } from "./your-data";
import { SettingsPanel } from "./settings-panel";
import { SignOutButton } from "./sign-out-button";

export const metadata = { title: "Your account · Sunset Soul" };

// You (Phase 4e, Build Spec 3.13): first name, the signed-in email, Invite a friend (PRD 6.12d),
// About Sunset Soul and Questions and help (PRD 6.13c), Admin for admin accounts, settings, and Sign out at the bottom. Header and bottom bar, with You selected.
export default function AccountPage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-4 pt-4 pb-8">
      <AppHeader />
      <h1 className="font-serif text-title-1">Your account</h1>
      <Suspense fallback={<p className="text-ink-muted">Loading…</p>}>
        <AccountDetails />
      </Suspense>
      <BottomBar current="you" />
    </main>
  );
}

async function AccountDetails() {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  const { env } = await getCloudflareContext({ async: true });
  const { settings, recordings, emails, friendEmails, sentToYou, toReview } = await withDrizzle(async (db) => ({
    settings: await getStorySettings(db, user.id),
    recordings: await countRecordings(db, user.id),
    emails: await getResponseEmailSettings(db, user.id),
    friendEmails: await getFriendEmails(db, user.id),
    sentToYou: await newSentBackCount(db, user.id),
    // Only admins get the Admin row; null hides it.
    toReview: (await checkAdmin(db, user.id, env.ADMIN_EMAILS)) ? await reviewCount(db) : null,
  }));
  return (
    <div className="flex flex-col gap-8">
      <FirstNameForm initial={user.name.trim()} />
      <div className="flex flex-col gap-1 rounded-ss-lg bg-surface-raised p-4">
        <p className="text-caption text-ink-muted">Signed in as</p>
        <p className="break-all">{user.email}</p>
      </div>
      <SentToYouRow newCount={sentToYou} />
      <InviteCard
        where="you_screen"
        heading="Know someone who'd love Sunset Soul?"
        body="Invite them to keep their sunsets and the stories behind them."
        link={inviteLink(env.BETTER_AUTH_URL)}
      />
      <AboutAndHelp />
      {toReview !== null && <AdminRow toReview={toReview} />}
      <SettingsPanel aiStoryHelp={settings?.aiStoryHelp ?? true} recordings={recordings} responseEmails={emails?.on ?? false} friendEmails={friendEmails} />
      <SignOutButton />
      <YourData />
      {/* Attribution required by the GeoNames licence (CC BY 4.0) for the town names. */}
      <p className="text-caption text-ink-muted">
        Place names from{" "}
        <a href="https://www.geonames.org" className="underline" target="_blank" rel="noreferrer">
          GeoNames
        </a>
        , licensed CC BY 4.0.
      </p>
    </div>
  );
}
