import { Gift, Package } from "lucide-react";
import { Badge } from "./Badge";

interface TicketStubProps {
  tipo: "cesta" | "brinquedo";
  numero: string;
  status: "senha_entregue" | "entregue" | "cancelada";
  subtitle?: string | null;
  meta?: string | null;
  compact?: boolean;
  highlight?: boolean;
  onClick?: () => void;
  ariaLabel?: string;
}

export function TicketStub({
  tipo,
  numero,
  status,
  subtitle,
  meta,
  compact = false,
  highlight = false,
  onClick,
  ariaLabel,
}: TicketStubProps) {
  const isCancelled = status === "cancelada";
  const isDelivered = status === "entregue";
  const iconBg = isCancelled
    ? "bg-[var(--bg-secondary)] text-[var(--text-muted)]"
    : tipo === "cesta"
    ? "bg-[var(--color-success-soft)] text-[var(--color-success)]"
    : "bg-[var(--color-primary-soft)] text-[var(--color-primary)]";

  const statusTone = isDelivered
    ? "success"
    : isCancelled
    ? "danger"
    : "warning";
  const statusLabel = isDelivered
    ? "Entregue"
    : isCancelled
    ? "Cancelada"
    : "Aguardando retirada";

  const content = (
    <div
      className={`flex items-center gap-3 rounded-xl border bg-[var(--bg-elevated)] transition-all card-contrast ${
        compact ? "px-3 py-2" : "px-4 py-3"
      } ${
        highlight
          ? "border-[var(--color-primary)] ring-2 ring-[var(--color-primary-soft)] shadow-sm"
          : isCancelled
          ? "border-[var(--border-default)] opacity-60"
          : "border-[var(--border-default)] hover:border-[var(--border-strong)]"
      }`}
    >
      <div
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${iconBg}`}
        aria-hidden="true"
      >
        {tipo === "cesta" ? (
          <Package className="h-5 w-5" />
        ) : (
          <Gift className="h-5 w-5" />
        )}
      </div>

      <div className="min-w-0 flex-1 text-left">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`font-mono-data font-bold tracking-wide ${
              compact ? "text-sm" : "text-base"
            } ${isCancelled ? "line-through text-[var(--text-muted)]" : "text-[var(--text-primary)]"}`}
          >
            {numero}
          </span>
          <Badge tone={statusTone}>{statusLabel}</Badge>
        </div>
        {subtitle && (
          <p className="mt-0.5 sm:truncate text-xs font-medium text-[var(--text-primary)] leading-snug">
            {subtitle}
          </p>
        )}
        {meta && (
          <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">{meta}</p>
        )}
      </div>
    </div>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={ariaLabel ?? `Senha ${numero}`}
        className="w-full cursor-pointer text-left"
      >
        {content}
      </button>
    );
  }

  return content;
}
