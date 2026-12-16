import type { ReactNode } from "react";

export function Card({
  title,
  subtitle,
  value,
  icon,
  children,
  className = "",
}: {
  title?: string;
  subtitle?: string;
  value?: string | number;
  icon?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div
      role="region"
      aria-label={title ?? "Cartão de conteúdo"}
      className={`p-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elevated)] shadow-[var(--shadow-card)] card-contrast transition-all hover:border-[var(--border-strong)] ${className}`}
    >
      {(title || icon) && (
        <div className="flex items-center justify-between mb-2 gap-2">
          {title && (
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              {title}
            </span>
          )}
          {icon && (
            <div className="p-2 rounded-xl bg-[var(--color-primary-soft)] text-[var(--color-primary)] shrink-0">
              {icon}
            </div>
          )}
        </div>
      )}

      {value !== undefined && (
        <p className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)] tabular-nums mt-1">
          {value}
        </p>
      )}

      {subtitle && (
        <p className="text-xs text-[var(--text-muted)] mt-1">{subtitle}</p>
      )}

      {children && <div className="mt-3">{children}</div>}
    </div>
  );
}
