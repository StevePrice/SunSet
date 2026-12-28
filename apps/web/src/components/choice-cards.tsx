"use client";

import type { ReactNode } from "react";

export type Choice<T extends string> = { value: T; label: string; detail: ReactNode };

/**
 * Big radio cards with a heading, as in "Who are you sending this to?" and "Share my story" on
 * Before you share (pictures 20 and 23). The chosen card gets a dark border.
 */
export function ChoiceCards<T extends string>({
  name,
  heading,
  description,
  choices,
  value,
  onChange,
  hideHeading = false,
}: {
  name: string;
  heading: string;
  /** For screen readers only, when the page's own title already asks the question (K14). */
  hideHeading?: boolean;
  description?: ReactNode;
  choices: Choice<T>[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <fieldset className="flex flex-col gap-3">
      <legend className={hideHeading ? "sr-only" : "mb-1 flex flex-col gap-1"}>
        <span className="font-serif text-title-3">{heading}</span>
        {description && <span className="block">{description}</span>}
      </legend>
      {choices.map((choice) => {
        const selected = value === choice.value;
        return (
          <label
            key={choice.value || "none"}
            className={`flex min-h-16 cursor-pointer items-center gap-4 rounded-ss-lg border-[1.5px] bg-surface-raised px-4 py-3 ${
              selected ? "border-ink" : "border-border-subtle"
            }`}
          >
            <input
              type="radio"
              name={name}
              checked={selected}
              onChange={() => onChange(choice.value)}
              className="size-6 shrink-0 accent-[var(--color-ink)]"
            />
            <span className="flex flex-col">
              <span className="text-label font-bold">{choice.label}</span>
              {choice.detail && <span className="text-caption text-ink-muted">{choice.detail}</span>}
            </span>
          </label>
        );
      })}
    </fieldset>
  );
}

export type StoryChoice = "voice" | "written";

/** "Share my story": With my voice / Just the written story (PRD 6.10f, decided November 28, 2026). */
export function ShareMyStory({
  name,
  voiceDetail,
  value,
  onChange,
}: {
  name: string;
  voiceDetail: string;
  value: StoryChoice;
  onChange: (value: StoryChoice) => void;
}) {
  return (
    <ChoiceCards<StoryChoice>
      name={name}
      heading="Share my story"
      choices={[
        { value: "voice", label: "With my voice", detail: voiceDetail },
        { value: "written", label: "Just the written story", detail: "No voice" },
      ]}
      value={value}
      onChange={onChange}
    />
  );
}
