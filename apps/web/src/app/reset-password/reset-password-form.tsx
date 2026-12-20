"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, useSyncExternalStore, type FormEvent } from "react";
import { Button } from "@/components/button";
import { PasswordField } from "@/components/password-field";
import { noticeClass } from "@/components/styles";
import { authClient } from "@/lib/auth-client";
import { PASSWORD_HINT, passwordProblem } from "@/lib/password-rules";
import { LINK_EXPIRED, signInMessage } from "@/lib/sign-in-messages";

// S5 Choose a new password (Sign In Build Spec, Part 2, picture 43), from the reset email. The
// reset link carries the email it was sent to, so Save and sign in can sign straight in; if that
// doesn't work (an account not confirmed yet, say), Sign in opens with the email filled in.
export function ResetPasswordForm() {
  const router = useRouter();
  const params = useSearchParams();
  const token = params.get("token");
  const email = params.get("email") ?? "";
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Save waits for the page's script, so an early tap isn't lost.
  const hydrated = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  if (!token || params.get("error")) {
    return (
      <div className={`${noticeClass} flex flex-col items-start gap-1`} role="status">
        <p>{LINK_EXPIRED}</p>
        <Link href="/sign-in?mode=forgot" className="inline-flex min-h-12 items-center text-label font-bold underline">
          Email me a new link
        </Link>
      </div>
    );
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const problem = passwordProblem(password);
    if (problem) return setError(problem);
    setBusy(true);
    setError(null);
    const result = await authClient.resetPassword({ newPassword: password, token: token! }).catch(() => ({ error: { status: 0 } }));
    if (result.error) {
      setBusy(false);
      setError(
        "code" in result.error && result.error.code === "INVALID_TOKEN"
          ? "That link has expired. Reset links work for 1 hour. Go back to Sign in and tap Forgot your password? for a new one."
          : signInMessage(result.error),
      );
      return;
    }
    if (email) {
      const signedIn = await authClient.signIn.email({ email, password, callbackURL: "/journal" }).catch(() => null);
      if (signedIn && !signedIn.error) {
        router.push("/journal");
        return;
      }
    }
    router.push(`/sign-in?reset=done${email ? `&email=${encodeURIComponent(email)}` : ""}`);
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5">
      {error && (
        <p role="alert" className={noticeClass}>
          {error}
        </p>
      )}
      <PasswordField
        label="New password"
        autoComplete="new-password"
        hint={PASSWORD_HINT}
        value={password}
        onChange={setPassword}
        autoFocus
      />
      <Button type="submit" variant="action" className="w-full" disabled={busy || !hydrated}>
        Save and sign in
      </Button>
    </form>
  );
}
