"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import { BackButton } from "@/components/app-nav";
import { Button } from "@/components/button";
import { Logo } from "@/components/logo";
import { EnvelopeIcon, PasswordField } from "@/components/password-field";
import { fieldClass, noticeClass } from "@/components/styles";
import { authClient } from "@/lib/auth-client";
import { PASSWORD_HINT, passwordProblem } from "@/lib/password-rules";
import { LINK_EXPIRED, signInMessage, type AuthError } from "@/lib/sign-in-messages";
import { CONTACT_EMAIL } from "@/lib/site";

// Sign in (Sign In Build Spec, Part 2, pictures 38–44). One screen with steps:
// S1 Sign in (email and password, the email link as a small second choice), S2 Create an account,
// S3 One more step (confirm your email), S4 Reset your password, S6 Check your email.
// The email typed on one step is kept on the others. Messages sit above the fields (Part 3).

export type SignInMode = "sign-in" | "sign-up" | "forgot";
/** Shown above the fields when the page opens: a link that expired, or a password just reset. */
export type SignInNotice = "link-expired" | "reset-done" | null;
type Providers = { google: boolean; apple: boolean };
type Step = { kind: SignInMode } | { kind: "sent"; what: "link" | "reset" } | { kind: "confirm" };

const CALLBACK = "/journal";
const ERROR_CALLBACK = "/sign-in?link=expired";
const SENT_AGAIN_MS = 30_000;

const emailLooksValid = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

export function SignInForm({
  providers,
  initialMode = "sign-in",
  initialNotice = null,
  initialEmail = "",
}: {
  providers: Providers;
  initialMode?: SignInMode;
  initialNotice?: SignInNotice;
  initialEmail?: string;
}) {
  const router = useRouter();
  const [step, setStep] = useState<Step>({ kind: initialMode });
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<SignInNotice>(initialNotice);
  const [error, setError] = useState<string | null>(null);
  const [sentAgain, setSentAgain] = useState(false);
  // The fields show before the page's script has loaded; a tap on Sign in or the email link before
  // then would do nothing, so the buttons wait until it has (a slow phone, or a test).
  const hydrated = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const blocked = busy || !hydrated;
  const heading = useRef<HTMLHeadingElement>(null);
  const firstStep = useRef(true);

  // A new step moves focus to its heading, so screen readers announce it.
  useEffect(() => {
    if (firstStep.current) {
      firstStep.current = false;
      return;
    }
    window.scrollTo(0, 0);
    heading.current?.focus();
  }, [step]);

  useEffect(() => {
    if (!sentAgain) return;
    const timer = setTimeout(() => setSentAgain(false), SENT_AGAIN_MS);
    return () => clearTimeout(timer);
  }, [sentAgain]);

  function go(next: Step, { keepPassword = false } = {}) {
    setStep(next);
    setError(null);
    setNotice(null);
    setSentAgain(false);
    if (!keepPassword) setPassword("");
  }

  /** Runs an auth request; on a refusal shows its message and returns the error. */
  async function run(request: () => Promise<{ error: AuthError | null }>): Promise<AuthError | null> {
    setBusy(true);
    setError(null);
    const result = await request().catch(() => ({ error: { status: 0 } as AuthError }));
    setBusy(false);
    if (result.error) setError(signInMessage(result.error));
    return result.error;
  }

  const sendLink = () => authClient.signIn.magicLink({ email: email.trim(), callbackURL: CALLBACK, errorCallbackURL: ERROR_CALLBACK });
  const sendReset = () =>
    authClient.requestPasswordReset({ email: email.trim(), redirectTo: `/reset-password?email=${encodeURIComponent(email.trim())}` });
  // Signing up again sends the right email for the address: the confirmation again, or S7.
  const sendSignUp = () => authClient.signUp.email({ name: "", email: email.trim(), password, callbackURL: CALLBACK });

  async function signIn(event: FormEvent) {
    event.preventDefault();
    setNotice(null);
    const refused = await run(() => authClient.signIn.email({ email: email.trim(), password, callbackURL: CALLBACK }));
    if (!refused) router.push(CALLBACK);
    // S1b: the password clears only when it didn't match; "too many tries" keeps it for the retry.
    else if (refused.code === "INVALID_EMAIL_OR_PASSWORD" || refused.code === "CREDENTIAL_ACCOUNT_NOT_FOUND") setPassword("");
  }

  async function emailMeALink() {
    setNotice(null);
    if (!emailLooksValid(email)) {
      setError("Type your email above first, then tap the link again.");
      return;
    }
    if (!(await run(sendLink))) go({ kind: "sent", what: "link" });
  }

  async function signUp(event: FormEvent) {
    event.preventDefault();
    const problem = passwordProblem(password);
    if (problem) return setError(problem);
    if (!(await run(sendSignUp))) go({ kind: "confirm" }, { keepPassword: true });
  }

  async function forgot(event: FormEvent) {
    event.preventDefault();
    if (!(await run(sendReset))) go({ kind: "sent", what: "reset" });
  }

  async function sendAgain(request: () => Promise<{ error: AuthError | null }>) {
    if (!(await run(request))) setSentAgain(true);
  }

  async function signInWith(provider: "google" | "apple") {
    setError(null);
    const result = await authClient.signIn.social({ provider, callbackURL: CALLBACK });
    if (result.error) setError(signInMessage(result.error));
  }

  const messages = (
    <>
      {notice === "link-expired" && (
        <div role="status" className={`${noticeClass} flex flex-col items-start gap-1`}>
          <p>{LINK_EXPIRED}</p>
          <button type="button" onClick={emailMeALink} disabled={blocked} className="inline-flex min-h-12 items-center text-label font-bold underline">
            Email me a new link
          </button>
          {!email && <p className="text-caption text-ink-muted">Type your email below first.</p>}
        </div>
      )}
      {notice === "reset-done" && (
        <p role="status" className={noticeClass}>
          Your new password is saved. Sign in below.
        </p>
      )}
      {error && (
        <p role="alert" className={noticeClass}>
          {error}
        </p>
      )}
    </>
  );

  const emailField = (
    <div className="flex flex-col gap-2">
      <label htmlFor="email" className="text-label font-bold">
        Your email
      </label>
      <input
        id="email"
        type="email"
        autoComplete="email"
        autoCapitalize="none"
        spellCheck={false}
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className={fieldClass}
      />
    </div>
  );

  const title = (text: string) => (
    <h1 ref={heading} tabIndex={-1} className="font-serif text-display outline-none">
      {text}
    </h1>
  );
  const intro = (text: string) => <p className="ss-story text-ink-story">{text}</p>;
  const terms = (
    <p className="text-caption text-ink-muted">
      By continuing you agree to the{" "}
      <Link href="/terms" className="underline">
        Terms
      </Link>{" "}
      and the{" "}
      <Link href="/privacy" className="underline">
        Privacy policy
      </Link>
      .
    </p>
  );
  const textLink = "inline-flex min-h-12 items-center text-label font-bold underline";

  if (step.kind === "sent" || step.kind === "confirm") {
    const link = step.kind === "sent" && step.what === "link";
    const reset = step.kind === "sent" && step.what === "reset";
    return (
      <Screen>
        <Logo width={135} />
        <EnvelopeIcon />
        {title(step.kind === "confirm" ? "One more step" : "Check your email")}
        <p>
          {step.kind === "confirm" ? (
            <>
              We sent an email to <strong>{email.trim()}</strong>. Tap <strong>Confirm email</strong> in it to finish creating your account.
            </>
          ) : (
            <>
              We sent a {link ? "sign-in" : "reset"} link to <strong>{email.trim()}</strong>. Tap the link in the email to{" "}
              {link ? "open your Journal" : "choose a new password"}.
            </>
          )}
        </p>
        <Card title={step.kind === "confirm" ? "Already have an account?" : `The link works for ${reset ? "1 hour" : "15 minutes"}`}>
          {step.kind === "confirm"
            ? "Then the email will help you sign in instead. Not in your inbox? Look in Junk or Spam."
            : `Open it on this phone if you can. Not in your inbox? Look in Junk or Spam. It comes from ${CONTACT_EMAIL}.`}
        </Card>
        {messages}
        <div className="mt-auto flex flex-col items-center gap-2 pt-6">
          <Button
            className="w-full"
            disabled={blocked || sentAgain}
            onClick={() => sendAgain(step.kind === "confirm" ? sendSignUp : link ? sendLink : sendReset)}
            aria-live="polite"
          >
            {sentAgain ? "Sent again" : step.kind === "confirm" ? "Send the email again" : "Send the link again"}
          </Button>
          <button
            type="button"
            className={textLink}
            onClick={() => {
              setEmail("");
              go({ kind: step.kind === "confirm" ? "sign-up" : reset ? "forgot" : "sign-in" });
            }}
          >
            Use a different email
          </button>
        </div>
      </Screen>
    );
  }

  if (step.kind === "sign-up") {
    return (
      <Screen>
        <BackButton onClick={() => go({ kind: "sign-in" })} />
        <div className="flex flex-col gap-3">
          {title("Create your account")}
          {intro("Start a Journal for your sunsets and the stories behind them.")}
        </div>
        {messages}
        <form onSubmit={signUp} className="flex flex-col gap-5">
          {emailField}
          <PasswordField
            label="Choose a password"
            autoComplete="new-password"
            hint={PASSWORD_HINT}
            value={password}
            onChange={setPassword}
          />
          <Button type="submit" variant="action" className="w-full" disabled={blocked}>
            Create account
          </Button>
        </form>
        <p className="text-caption text-ink-muted">We&apos;ll ask your first name next, so friends know who shared a sunset.</p>
        <hr className="border-divider" />
        <div className="flex flex-col items-start">
          <p>Already have an account?</p>
          <button type="button" className={textLink} onClick={() => go({ kind: "sign-in" })}>
            Sign in
          </button>
        </div>
        {terms}
      </Screen>
    );
  }

  if (step.kind === "forgot") {
    return (
      <Screen>
        <BackButton onClick={() => go({ kind: "sign-in" })} />
        <div className="flex flex-col gap-3">
          {title("Reset your password")}
          {intro("Enter your email and we'll send a link to choose a new password. It works for 1 hour.")}
        </div>
        {messages}
        <form onSubmit={forgot} className="flex flex-col gap-5">
          {emailField}
          <Button type="submit" variant="action" className="w-full" disabled={blocked}>
            Email me a reset link
          </Button>
        </form>
        <p className="text-caption text-ink-muted">Signed in with an email link before? This also lets you add a password.</p>
      </Screen>
    );
  }

  return (
    <Screen>
      <Logo width={135} />
      <div className="flex flex-col gap-3">
        {title("Sign in to Sunset Soul")}
        {intro("Your sunsets, your stories, shared with family and friends.")}
      </div>
      {messages}
      <form onSubmit={signIn} className="flex flex-col gap-5">
        {emailField}
        <PasswordField label="Password" autoComplete="current-password" value={password} onChange={setPassword} />
        <button type="button" className={`${textLink} self-start`} onClick={() => go({ kind: "forgot" })}>
          Forgot your password?
        </button>
        <Button type="submit" variant="action" className="w-full" disabled={blocked}>
          Sign in
        </Button>
      </form>
      <button type="button" className={`${textLink} self-center`} onClick={emailMeALink} disabled={blocked}>
        Email me a sign-in link instead
      </button>

      {(providers.apple || providers.google) && (
        <div className="flex flex-col gap-3">
          <p className="flex items-center gap-4 text-caption text-ink-muted" aria-hidden>
            <span className="h-px flex-1 bg-divider" />
            or
            <span className="h-px flex-1 bg-divider" />
          </p>
          {providers.apple && (
            <Button className="w-full" onClick={() => signInWith("apple")}>
              Continue with Apple
            </Button>
          )}
          {providers.google && (
            <Button className="w-full" onClick={() => signInWith("google")}>
              Continue with Google
            </Button>
          )}
        </div>
      )}

      <hr className="border-divider" />
      <div className="flex flex-col gap-3">
        <p>New to Sunset Soul?</p>
        <Button className="w-full" disabled={!hydrated} onClick={() => go({ kind: "sign-up" })}>
          Create an account
        </Button>
      </div>
      {terms}
    </Screen>
  );
}

function Screen({ children }: { children: ReactNode }) {
  return <div className="flex flex-1 flex-col gap-6">{children}</div>;
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2 rounded-ss-lg bg-surface-sunken p-5">
      <p className="text-label font-bold">{title}</p>
      <p>{children}</p>
    </div>
  );
}
