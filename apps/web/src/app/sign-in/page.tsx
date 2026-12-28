import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { getEnabledSocialProviders } from "@/lib/auth";
import { SignInForm, type SignInMode, type SignInNotice } from "./sign-in-form";

export const metadata = { title: "Sign in · Sunset Soul" };

export default function SignInPage(props: PageProps<"/sign-in">) {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col px-4 pt-10 pb-8">
      <Suspense fallback={<p className="text-ink-muted">Loading…</p>}>
        <SignInOptions searchParams={props.searchParams} />
      </Suspense>
      {/* PRD 6.13c: when people most wonder whether it's safe, or whether there's an app to download. */}
      <p className="mt-8 text-center text-caption">
        Questions?{" "}
        <Link href="/faq?from=sign_in" className="inline-flex min-h-12 items-center font-bold underline">
          Read the FAQ
        </Link>
      </p>
    </main>
  );
}

const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

async function SignInOptions({ searchParams }: { searchParams: PageProps<"/sign-in">["searchParams"] }) {
  // Which providers are configured is a runtime setting, not something to bake in at build.
  await connection();
  const providers = await getEnabledSocialProviders();
  const params = await searchParams;
  // ?mode=sign-up: "Start your own sunset Journal" on a Share Page. ?mode=forgot: the S7 email's
  // "Choose a new password". ?link=expired: an old sign-in or confirmation link. ?reset=done: a
  // new password saved but not signed in (with ?email= from the reset link).
  const mode = one(params.mode);
  const initialMode: SignInMode = mode === "sign-up" || mode === "forgot" ? mode : "sign-in";
  const initialNotice: SignInNotice = one(params.link) === "expired" ? "link-expired" : one(params.reset) === "done" ? "reset-done" : null;
  const email = one(params.email)?.slice(0, 254) ?? "";
  return <SignInForm providers={providers} initialMode={initialMode} initialNotice={initialNotice} initialEmail={email} />;
}
