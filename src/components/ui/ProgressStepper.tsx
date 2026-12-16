import { Check, Clock } from "lucide-react";

export interface StepItem {
  label: string;
  state: "done" | "waitlist" | "pending";
}

export function ProgressStepper({ steps }: { steps: StepItem[] }) {
  return (
    <div className="pt-3 border-t border-[var(--border-default)]">
      <div className="grid grid-cols-4 items-start gap-1">
        {steps.map((step, idx) => {
          const isLast = idx === steps.length - 1;
          const prevDone = idx > 0 && steps[idx - 1].state === "done";
          const lineColor =
            step.state === "done"
              ? "bg-[var(--color-success)]"
              : step.state === "waitlist"
              ? "bg-[var(--raw-amarelo)]"
              : prevDone
              ? "bg-[var(--border-strong)]"
              : "bg-[var(--border-default)]";

          const circleClass =
            step.state === "done"
              ? "bg-[var(--color-success)] border-[var(--color-success)] text-white"
              : step.state === "waitlist"
              ? "bg-[var(--raw-amarelo)] border-[var(--raw-amarelo)] text-[#2B2118]"
              : "bg-[var(--bg-elevated)] border-[var(--border-strong)] text-[var(--text-muted)]";

          const nextDone = !isLast && steps[idx + 1].state === "done";
          const nextWait = !isLast && steps[idx + 1].state === "waitlist";
          const rightLineColor = nextDone
            ? "bg-[var(--color-success)]"
            : nextWait
            ? "bg-[var(--raw-amarelo)]"
            : step.state === "done"
            ? "bg-[var(--color-success)]/45"
            : "bg-[var(--border-default)]";

          return (
            <div key={step.label} className="relative flex flex-col items-center text-center">
              {idx > 0 && (
                <span
                  aria-hidden="true"
                  className={`absolute left-0 top-3 h-[3px] w-1/2 -translate-y-1/2 ${lineColor}`}
                />
              )}
              {!isLast && (
                <span
                  aria-hidden="true"
                  className={`absolute right-0 top-3 h-[3px] w-1/2 -translate-y-1/2 ${rightLineColor}`}
                />
              )}

              <span
                className={`relative z-10 inline-flex h-6 w-6 items-center justify-center rounded-full border-2 text-[10px] font-bold transition-colors ${circleClass}`}
              >
                {step.state === "done" ? (
                  <Check className="h-3.5 w-3.5 stroke-[2.75]" />
                ) : step.state === "waitlist" ? (
                  <Clock className="h-3.5 w-3.5 stroke-[2.5]" />
                ) : (
                  <span className="h-1.5 w-1.5 rounded-full bg-current opacity-50" />
                )}
              </span>

              <span
                className={`mt-1.5 text-[11px] leading-tight ${
                  step.state === "done"
                    ? "font-semibold text-[var(--text-primary)]"
                    : step.state === "waitlist"
                    ? "font-semibold text-amber-700 dark:text-amber-300"
                    : "font-medium text-[var(--text-muted)]"
                }`}
              >
                {step.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
