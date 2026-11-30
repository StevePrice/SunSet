import { Suspense } from "react";
import { Logo } from "@/components/logo";
import { ResetPasswordForm } from "./reset-password-form";

export const metadata = { title: "Choose a new password · Sunset Soul" };

export default function ResetPasswordPage() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col gap-6 px-4 pt-10 pb-8">
      <Logo width={135} />
      <h1 className="font-serif text-display">Choose a new password</h1>
      <Suspense fallback={<p className="text-ink-muted">Loading…</p>}>
        <ResetPasswordForm />
      </Suspense>
    </main>
  );
}
