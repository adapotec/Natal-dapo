import type { ReactNode } from "react";

export type BadgeTone =
  | "neutral"
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "pine"
  | "crimson"
  | "ink";

const TONE_MAP: Record<BadgeTone, string> = {
  neutral:
    "bg-[var(--bg-secondary)] text-[var(--text-secondary)] border-[var(--border-default)]",
  success:
    "bg-[var(--color-success-soft)] text-[var(--color-success)] border-[var(--color-success)]/25",
  warning:
    "bg-amber-500/15 text-amber-800 dark:text-amber-200 border-amber-500/35",
  danger:
    "bg-[var(--color-danger-soft)] text-[var(--color-danger)] border-[var(--color-danger)]/25",
  info:
    "bg-[var(--color-secondary-soft)] text-[var(--color-secondary)] border-[var(--color-secondary)]/25",
  pine: "bg-[var(--color-success)] text-white border-transparent",
  crimson:
    "bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-[var(--color-primary)]/25",
  ink: "bg-[var(--color-primary)] text-white border-transparent",
};

export function Badge({
  children,
  tone = "neutral",
  className = "",
}: {
  children: ReactNode;
  tone?: BadgeTone;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${TONE_MAP[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
