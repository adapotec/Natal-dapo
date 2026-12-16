import type { ReactNode } from "react";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";

type AlertVariant = "error" | "success" | "warning" | "info";

const ALERT_STYLES: Record<AlertVariant, string> = {
  error:
    "border-[var(--color-danger)]/30 bg-[var(--color-danger-soft)] text-[var(--color-danger)]",
  success: "border-transparent bg-emerald-600 text-white shadow-md",
  warning:
    "border-amber-500/40 bg-[var(--color-warning-soft)] text-amber-900 dark:text-amber-200",
  info: "border-[var(--border-default)] bg-[var(--bg-secondary)] text-[var(--text-primary)]",
};

export function Alert({
  variant = "info",
  title,
  children,
  onClose,
  className = "",
}: {
  variant?: AlertVariant;
  title?: string;
  children: ReactNode;
  onClose?: () => void;
  className?: string;
}) {
  const Icon =
    variant === "error" || variant === "warning"
      ? AlertCircle
      : variant === "success"
      ? CheckCircle2
      : Info;

  return (
    <div
      role={variant === "error" || variant === "warning" ? "alert" : "status"}
      className={`flex items-start gap-3 rounded-xl border p-4 text-sm font-medium ${ALERT_STYLES[variant]} ${className}`}
    >
      <Icon className="mt-0.5 h-5 w-5 shrink-0" />
      <div className="flex-1 min-w-0">
        {title && <p className="font-bold mb-0.5">{title}</p>}
        <div className="leading-relaxed">{children}</div>
      </div>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Dispensar aviso"
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg hover:bg-black/10 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
