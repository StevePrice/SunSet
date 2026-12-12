"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/button";
import { claimSunsetsAction, declineClaimAction } from "../actions";

/** The drawn check on each photo: never colour alone (Build Spec 2.4b). */
function Check({ on }: { on: boolean }) {
  return (
    <span
      aria-hidden
      className={`absolute top-2 right-2 flex size-8 items-center justify-center rounded-ss-pill border-2 ${
        on ? "border-on-action bg-action text-on-action" : "border-on-action bg-photo-scrim text-transparent"
      }`}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
        <path d="M5 12.5l4.5 4.5L19 7.5" />
      </svg>
    </span>
  );
}

export function CheckSunsets({ ownerName, sunsets }: { ownerName: string; sunsets: { id: string; alt: string }[] }) {
  const router = useRouter();
  const [unchecked, setUnchecked] = useState<Set<string>>(new Set());
  const [pending, startTransition] = useTransition();
  const checked = sunsets.filter((s) => !unchecked.has(s.id));
  const one = sunsets.length === 1;

  function toggle(id: string) {
    setUnchecked((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function add() {
    startTransition(async () => {
      const { added } = await claimSunsetsAction(checked.map((s) => s.id));
      router.replace(added ? "/welcome/arrived" : "/journal");
    });
  }

  return (
    <>
      <div className="flex flex-col gap-2">
        <h1 className="font-serif text-title-1">
          {one ? `A sunset ${ownerName} shared with you` : `${sunsets.length} sunsets ${ownerName} shared with you`}
        </h1>
        <p>{one ? "Add it to your Journal, with its story. Uncheck it if it isn't yours." : "Uncheck any that aren't yours."}</p>
      </div>

      <ul className="grid grid-cols-2 gap-3" aria-label="Sunsets to add">
        {sunsets.map((sunset) => {
          const on = !unchecked.has(sunset.id);
          return (
            <li key={sunset.id}>
              <button
                type="button"
                onClick={() => toggle(sunset.id)}
                aria-pressed={on}
                aria-label={sunset.alt}
                disabled={pending}
                className="relative block aspect-square w-full overflow-hidden rounded-ss-md"
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- a small private photo, served as is */}
                <img src={`/claim/photo/${sunset.id}`} alt="" className={`size-full object-cover ${on ? "" : "opacity-50"}`} />
                <Check on={on} />
              </button>
            </li>
          );
        })}
      </ul>

      <div className="mt-auto flex flex-col items-center gap-2">
        <Button variant="action" className="w-full" onClick={add} disabled={pending || checked.length === 0}>
          {pending
            ? "Adding…"
            : checked.length === sunsets.length
              ? one
                ? "Add it to my Journal"
                : "Add them to my Journal"
              : checked.length === 1
                ? "Add 1 to my Journal"
                : `Add ${checked.length} to my Journal`}
        </Button>
        <button
          type="button"
          disabled={pending}
          onClick={() => startTransition(() => declineClaimAction())}
          className="inline-flex min-h-12 items-center text-label text-ink-muted underline"
        >
          {one ? "This isn't mine" : "None of these are mine"}
        </button>
      </div>
    </>
  );
}
