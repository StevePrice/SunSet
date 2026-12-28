"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/button";
import { fieldClass, noticeClass } from "@/components/styles";
import { MAX_FIRST_NAME_LENGTH } from "@/lib/first-name";
import { saveFirstNameAction } from "../account/actions";
import { claimSunsetsAction } from "./actions";

export function WelcomeForm({
  suggestedName = null,
  ownerName = null,
  claim = null,
}: {
  /** From a personal or set link (Phase 4g, 2.4): the name the owner gave them. */
  suggestedName?: string | null;
  ownerName?: string | null;
  /** What the link brings: one sunset is added straight away; more go to the check screen (2.4b). */
  claim?: { single: string } | { many: true } | null;
}) {
  const router = useRouter();
  const [name, setName] = useState(suggestedName ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const preview = name.trim() || "Your name";

  function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await saveFirstNameAction(name);
      if ("error" in result) setError(result.error);
      else if (claim && "many" in claim) router.replace("/welcome/sunsets");
      else if (claim) {
        const { added } = await claimSunsetsAction([claim.single]);
        router.replace(added ? "/welcome/arrived" : "/journal");
      } else router.replace("/journal");
    });
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-1 flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h2 className="font-serif text-title-2">What&apos;s your first name?</h2>
        <p>Friends see it when you share a sunset.</p>
      </div>

      <div className="flex flex-col gap-1 rounded-ss-lg bg-surface-sunken p-4" aria-live="polite">
        <p className="text-caption text-ink-muted">What friends will see</p>
        <p>
          <strong>{preview}</strong> shared a sunset with you
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="first-name" className="text-label font-bold">
          First name
        </label>
        <input
          id="first-name"
          className={fieldClass}
          autoComplete="given-name"
          maxLength={MAX_FIRST_NAME_LENGTH}
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          aria-describedby="first-name-hint"
        />
        <p id="first-name-hint" className="text-caption text-ink-muted">
          {suggestedName
            ? `We filled it in from ${ownerName ? `${ownerName}'s` : "your"} link. Change it if you like.`
            : "You can change it later in your account."}
        </p>
      </div>

      {error && (
        <p role="alert" className={noticeClass}>
          {error}
        </p>
      )}

      <Button type="submit" variant="action" className="mt-auto w-full" disabled={pending}>
        {pending ? "Saving…" : "Continue"}
      </Button>
    </form>
  );
}
