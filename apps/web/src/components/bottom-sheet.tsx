import type { ReactNode } from "react";

/** A bottom sheet over a dimmed screen (the microphone note, the first-use AI notice, the level sheets). */
export function BottomSheet({ labelledBy, children }: { labelledBy: string; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-30 flex items-end bg-photo-scrim" role="dialog" aria-modal="true" aria-labelledby={labelledBy}>
      <div className="mx-auto flex max-h-full w-full max-w-2xl flex-col gap-4 overflow-y-auto rounded-t-ss-lg bg-surface-raised px-5 pt-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
        {children}
      </div>
    </div>
  );
}
