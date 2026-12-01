// Sunrise or Sunset (MVP PRD 6.11): the line icons, the "· Sunrise" on a date line, and the
// Sunset | Sunrise switch on New sunset and Edit. Sunsets show nothing extra on a date line, since
// sunset is the usual case; people who never save a sunrise never see a word about them.
import type { SkyMoment } from "@/lib/sky-moment";

const iconProps = {
  "aria-hidden": true,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  className: "inline-block shrink-0",
} as const;

/** Sun on the horizon with an arrow up. */
export function SunriseIcon({ size = 16 }: { size?: number }) {
  return (
    <svg {...iconProps} width={size} height={size}>
      <path d="M12 3v7M9 6l3-3 3 3M5 18a7 7 0 0 1 14 0M3 21h18" />
    </svg>
  );
}

/** Sun on the horizon with an arrow down. */
export function SunsetIcon({ size = 16 }: { size?: number }) {
  return (
    <svg {...iconProps} width={size} height={size}>
      <path d="M12 3v7M9 7l3 3 3-3M5 18a7 7 0 0 1 14 0M3 21h18" />
    </svg>
  );
}

/** " · [icon] Sunrise" after a date, for sunrises only. Inherits the date line's quiet colour. */
export function SunriseMark({ moment }: { moment: SkyMoment }) {
  if (moment !== "sunrise") return null;
  return (
    <>
      {" · "}
      <span className="inline-flex items-baseline gap-1 whitespace-nowrap">
        <span className="self-center">
          <SunriseIcon size={15} />
        </span>
        Sunrise
      </span>
    </>
  );
}

/**
 * The two-part Sunset | Sunrise switch (6.11b). Sunset is on the left. Radio buttons, so it works
 * with a keyboard and screen readers; the chosen side is raised and bold, not only a colour.
 */
export function SkyMomentSwitch({
  value,
  onChange,
  disabled = false,
  name = "skyMoment",
}: {
  value: SkyMoment;
  onChange: (moment: SkyMoment) => void;
  disabled?: boolean;
  name?: string;
}) {
  const options: { value: SkyMoment; label: string; icon: React.ReactNode }[] = [
    { value: "sunset", label: "Sunset", icon: <SunsetIcon size={22} /> },
    { value: "sunrise", label: "Sunrise", icon: <SunriseIcon size={22} /> },
  ];
  return (
    <fieldset className="flex flex-col gap-2" disabled={disabled}>
      <legend className="mb-2 text-caption text-ink-muted">Sunrise or sunset?</legend>
      <div className="grid grid-cols-2 rounded-ss-pill border border-border-subtle bg-surface-sunken p-1">
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <label
              key={option.value}
              className={`inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-ss-pill border px-3 text-label has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-focus-ring ${
                selected ? "border-border-subtle bg-surface-raised font-bold text-ink" : "border-transparent text-ink-muted"
              }`}
            >
              <input
                type="radio"
                name={name}
                value={option.value}
                checked={selected}
                onChange={() => onChange(option.value)}
                className="sr-only"
              />
              {option.icon}
              {option.label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
