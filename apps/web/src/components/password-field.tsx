"use client";

import { useId, useState } from "react";
import { fieldClass } from "@/components/styles";

/**
 * A labelled password field with Show inside it (Sign In Build Spec, Part 2: Show on every
 * password field). `current-password` or `new-password` lets phones offer saved and suggested ones.
 */
export function PasswordField({
  label,
  value,
  onChange,
  autoComplete,
  hint,
  minLength,
  autoFocus,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: "current-password" | "new-password";
  hint?: string;
  minLength?: number;
  autoFocus?: boolean;
}) {
  const id = useId();
  const [shown, setShown] = useState(false);
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-label font-bold">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={shown ? "text" : "password"}
          autoComplete={autoComplete}
          autoCapitalize="none"
          spellCheck={false}
          minLength={minLength}
          required
          autoFocus={autoFocus}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-describedby={hint ? `${id}-hint` : undefined}
          className={`${fieldClass} pr-20`}
        />
        <button
          type="button"
          onClick={() => setShown((s) => !s)}
          aria-pressed={shown}
          aria-label={shown ? "Hide password" : "Show password"}
          className="absolute top-0 right-0 inline-flex min-h-12 min-w-16 items-center justify-center px-3 text-label font-bold underline"
        >
          {shown ? "Hide" : "Show"}
        </button>
      </div>
      {hint && (
        <p id={`${id}-hint`} className="text-caption text-ink-muted">
          {hint}
        </p>
      )}
    </div>
  );
}

/** The envelope on Check your email and One more step (pictures 41 and 44). */
export function EnvelopeIcon() {
  return (
    <svg aria-hidden focusable="false" width={56} height={56} viewBox="0 0 56 56" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
      <rect x="6" y="18" width="44" height="30" rx="5" />
      <path d="m7 21 21 14 21-14" />
      <path d="M28 4v6M17 7l3 5M39 7l-3 5" />
    </svg>
  );
}
