"use client";

import { useMemo, useState } from "react";
import {
  Boxes,
  CheckCircle2,
  ChevronDown,
  Clock,
  History,
  PackageMinus,
  PackagePlus,
  QrCode,
  RefreshCw,
  Star,
  Trash2,
  UserCheck,
  UserCog,
  UserPlus,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Badge, type BadgeTone } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";

export type LogCategoria =
  | "todas"
  | "senhas"
  | "estoque"
  | "familias"
  | "espera";

export interface ActivityLogItem {
  id: string;
  categoria: string;
  acao: string;
  titulo: string;
  descricao: string | null;
  ator_nome: string;
  beneficiario_id: string | null;
  created_at: string;
}

interface DashboardActivityLogsProps {
  edicaoId: string;
  initialLogs: ActivityLogItem[];
  initialHasMore: boolean;
}

const PAGE_SIZE = 10;

const LOG_TABS: ReadonlyArray<{ id: LogCategoria; label: string }> = [
  { id: "todas", label: "Tudo" },
  { id: "senhas", label: "Senhas" },
  { id: "estoque", label: "Estoque" },
  { id: "familias", label: "Famílias" },
  { id: "espera", label: "Espera" },
];

const LOG_DATE_FORMATTER = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "America/Sao_Paulo",
});

function formatLogTimestamp(iso: string): string {
  const formatted = LOG_DATE_FORMATTER.format(new Date(iso));
  return formatted.replace(", ", " • ");
}

interface LogVisualStyle {
  icon: LucideIcon;
  iconWrapCls: string;
  badgeTone: BadgeTone;
  badgeLabel: string;
}

const LOG_VISUAL_BY_ACTION: Record<string, Omit<LogVisualStyle, "badgeLabel">> = {
  senha_entregue: {
    icon: CheckCircle2,
    iconWrapCls:
      "border-[var(--color-success)]/30 bg-[var(--color-success-soft)] text-[var(--color-success)]",
    badgeTone: "pine",
  },
  senha_cancelada: {
    icon: XCircle,
    iconWrapCls:
      "border-[var(--color-danger)]/30 bg-[var(--color-danger-soft)] text-[var(--color-danger)]",
    badgeTone: "danger",
  },
  senha_removida: {
    icon: XCircle,
    iconWrapCls:
      "border-[var(--color-danger)]/30 bg-[var(--color-danger-soft)] text-[var(--color-danger)]",
    badgeTone: "danger",
  },
  senha_vinculada: {
    icon: QrCode,
    iconWrapCls:
      "border-[var(--color-primary)]/30 bg-[var(--color-primary-soft)] text-[var(--color-primary)]",
    badgeTone: "crimson",
  },
  estoque_entrada: {
    icon: PackagePlus,
    iconWrapCls:
      "border-[var(--color-success)]/30 bg-[var(--color-success-soft)] text-[var(--color-success)]",
    badgeTone: "success",
  },
  estoque_ajuste_saida: {
    icon: PackageMinus,
    iconWrapCls:
      "border-amber-500/35 bg-[var(--color-warning-soft)] text-[var(--raw-marrom)] dark:text-[var(--raw-amarelo)]",
    badgeTone: "warning",
  },
  estoque_removido: {
    icon: PackageMinus,
    iconWrapCls:
      "border-[var(--color-danger)]/30 bg-[var(--color-danger-soft)] text-[var(--color-danger)]",
    badgeTone: "danger",
  },
  familia_cadastrada: {
    icon: UserPlus,
    iconWrapCls:
      "border-[var(--color-success)]/30 bg-[var(--color-success-soft)] text-[var(--color-success)]",
    badgeTone: "success",
  },
  crianca_adicionada: {
    icon: UserPlus,
    iconWrapCls:
      "border-[var(--color-success)]/30 bg-[var(--color-success-soft)] text-[var(--color-success)]",
    badgeTone: "success",
  },
  familia_status: {
    icon: UserCheck,
    iconWrapCls:
      "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300",
    badgeTone: "neutral",
  },
  familia_favorito: {
    icon: Star,
    iconWrapCls:
      "border-amber-500/35 bg-[var(--color-warning-soft)] text-[var(--raw-marrom)] dark:text-[var(--raw-amarelo)]",
    badgeTone: "warning",
  },
  familia_excluida: {
    icon: Trash2,
    iconWrapCls:
      "border-[var(--color-danger)]/30 bg-[var(--color-danger-soft)] text-[var(--color-danger)]",
    badgeTone: "danger",
  },
  crianca_excluida: {
    icon: Trash2,
    iconWrapCls:
      "border-[var(--color-danger)]/30 bg-[var(--color-danger-soft)] text-[var(--color-danger)]",
    badgeTone: "danger",
  },
  espera_convertida: {
    icon: CheckCircle2,
    iconWrapCls:
      "border-[var(--color-success)]/30 bg-[var(--color-success-soft)] text-[var(--color-success)]",
    badgeTone: "success",
  },
  espera_cancelada: {
    icon: XCircle,
    iconWrapCls:
      "border-[var(--color-danger)]/30 bg-[var(--color-danger-soft)] text-[var(--color-danger)]",
    badgeTone: "danger",
  },
  espera_removida: {
    icon: XCircle,
    iconWrapCls:
      "border-[var(--color-danger)]/30 bg-[var(--color-danger-soft)] text-[var(--color-danger)]",
    badgeTone: "danger",
  },
};

const CATEGORY_META: Record<
  string,
  { badgeLabel: string; fallbackIcon: LucideIcon; fallbackTone: BadgeTone }
> = {
  senhas: {
    badgeLabel: "Senhas",
    fallbackIcon: QrCode,
    fallbackTone: "crimson",
  },
  estoque: {
    badgeLabel: "Estoque",
    fallbackIcon: Boxes,
    fallbackTone: "neutral",
  },
  familias: {
    badgeLabel: "Famílias",
    fallbackIcon: UserCog,
    fallbackTone: "neutral",
  },
  espera: {
    badgeLabel: "Espera",
    fallbackIcon: Clock,
    fallbackTone: "warning",
  },
};

function getLogVisual(categoria: string, acao: string): LogVisualStyle {
  const catMeta = CATEGORY_META[categoria] ?? {
    badgeLabel: "Sistema",
    fallbackIcon: History,
    fallbackTone: "neutral" as BadgeTone,
  };
  const specific = LOG_VISUAL_BY_ACTION[acao];

  if (specific) {
    return {
      ...specific,
      badgeLabel: catMeta.badgeLabel,
    };
  }

  return {
    icon: catMeta.fallbackIcon,
    iconWrapCls:
      "border-[var(--border-default)] bg-[var(--bg-secondary)] text-[var(--text-secondary)]",
    badgeTone: catMeta.fallbackTone,
    badgeLabel: catMeta.badgeLabel,
  };
}

export function DashboardActivityLogs({
  edicaoId,
  initialLogs,
  initialHasMore,
}: DashboardActivityLogsProps) {
  const supabase = useMemo(() => createClient(), []);
  const [activeTab, setActiveTab] = useState<LogCategoria>("todas");
  const [items, setItems] = useState<ActivityLogItem[]>(initialLogs);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [loadingTab, setLoadingTab] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function queryLogs(categoria: LogCategoria, offset: number) {
    let query = supabase
      .from("logs_movimentacoes")
      .select(
        "id, categoria, acao, titulo, descricao, ator_nome, beneficiario_id, created_at"
      )
      .eq("edicao_id", edicaoId)
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .range(offset, offset + PAGE_SIZE);

    if (categoria !== "todas") {
      query = query.eq("categoria", categoria);
    }

    const { data, error } = await query;
    if (error) {
      throw new Error(error.message);
    }
    const rows = (data ?? []) as ActivityLogItem[];
    return {
      page: rows.slice(0, PAGE_SIZE),
      more: rows.length > PAGE_SIZE,
    };
  }

  async function handleSelectTab(tab: LogCategoria) {
    setActiveTab(tab);
    setErrorMsg(null);
    setLoadingTab(true);
    try {
      const res = await queryLogs(tab, 0);
      setItems(res.page);
      setHasMore(res.more);
    } catch {
      setErrorMsg("Não foi possível carregar os registros desta categoria.");
    } finally {
      setLoadingTab(false);
    }
  }

  async function handleRefresh() {
    setErrorMsg(null);
    setLoadingTab(true);
    try {
      const res = await queryLogs(activeTab, 0);
      setItems(res.page);
      setHasMore(res.more);
    } catch {
      setErrorMsg("Não foi possível atualizar o histórico agora.");
    } finally {
      setLoadingTab(false);
    }
  }

  async function handleLoadMore() {
    if (loadingMore || loadingTab || !hasMore) return;
    setErrorMsg(null);
    setLoadingMore(true);
    try {
      const res = await queryLogs(activeTab, items.length);
      setItems((prev) => {
        const existing = new Set(prev.map((item) => item.id));
        return [...prev, ...res.page.filter((item) => !existing.has(item.id))];
      });
      setHasMore(res.more);
    } catch {
      setErrorMsg("Não foi possível carregar mais movimentações.");
    } finally {
      setLoadingMore(false);
    }
  }

  return (
    <section
      aria-label="Histórico de movimentações do sistema"
      className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-5 sm:p-6 shadow-[var(--shadow-card)] card-contrast space-y-4"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] text-[var(--color-primary)]">
            <History className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-base sm:text-lg font-extrabold text-[var(--text-primary)]">
              Histórico de Movimentações
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Senhas vinculadas/entregues, estoque, cadastros e fila de espera em
              tempo real
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label="Filtrar movimentações por categoria"
            className="grid grid-cols-3 sm:inline-flex w-full sm:w-auto rounded-2xl sm:rounded-full border border-[var(--border-default)] bg-[var(--bg-secondary)] p-1 text-xs font-semibold gap-1 sm:gap-0"
          >
            {LOG_TABS.map((tab) => {
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  disabled={loadingTab && selected}
                  onClick={() => handleSelectTab(tab.id)}
                  className={`min-h-[44px] sm:min-h-[34px] rounded-xl sm:rounded-full px-3 py-1.5 sm:py-1 text-center transition cursor-pointer ${
                    selected
                      ? "bg-[var(--text-primary)] text-[var(--bg-elevated)] shadow-2xs"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={loadingTab}
            aria-label="Atualizar histórico de movimentações"
            title="Atualizar histórico"
            className="inline-flex min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] items-center justify-center rounded-full border border-[var(--border-default)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition cursor-pointer disabled:opacity-50"
          >
            <RefreshCw
              className={`h-4 w-4 ${loadingTab ? "animate-spin" : ""}`}
            />
          </button>
        </div>
      </div>

      {errorMsg && (
        <p
          role="alert"
          className="rounded-xl border border-[var(--color-danger)]/30 bg-[var(--color-danger-soft)] px-3.5 py-2.5 text-xs font-medium text-[var(--color-danger)]"
        >
          {errorMsg}
        </p>
      )}

      {loadingTab ? (
        <div className="space-y-2.5 py-2" aria-busy="true">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="h-14 rounded-xl bg-[var(--bg-secondary)] animate-pulse"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--border-default)] bg-[var(--bg-secondary)]/50 px-4 py-8 text-center">
          <p className="text-sm font-semibold text-[var(--text-primary)]">
            Nenhuma movimentação registrada nesta categoria
          </p>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Novas ações de equipe aparecem aqui automaticamente conforme ocorrem.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-[var(--border-default)]">
          {items.map((ev) => {
            const visual = getLogVisual(ev.categoria, ev.acao);
            const Icon = visual.icon;

            return (
              <li
                key={ev.id}
                className="py-3 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <span
                    aria-hidden="true"
                    className={`mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border ${visual.iconWrapCls}`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>

                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-[var(--text-primary)] leading-snug">
                        {ev.titulo}
                      </span>
                      <Badge tone={visual.badgeTone}>{visual.badgeLabel}</Badge>
                    </div>
                    {ev.descricao && (
                      <p className="text-xs text-[var(--text-secondary)] leading-relaxed break-words">
                        {ev.descricao}
                      </p>
                    )}
                  </div>
                </div>

                <div className="pl-11 sm:pl-0 flex flex-wrap sm:flex-col sm:items-end gap-x-2 gap-y-0.5 text-[11px] text-[var(--text-muted)] shrink-0 tabular-nums">
                  <span className="font-semibold text-[var(--text-secondary)]">
                    {ev.ator_nome}
                  </span>
                  <span>{formatLogTimestamp(ev.created_at)}</span>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {hasMore && !loadingTab && (
        <div className="pt-1 flex justify-center">
          <Button
            variant="secondary"
            size="sm"
            disabled={loadingMore}
            onClick={handleLoadMore}
            className="w-full sm:w-auto"
          >
            <ChevronDown className="h-4 w-4" />
            {loadingMore ? "Carregando..." : "Carregar mais movimentações"}
          </Button>
        </div>
      )}
    </section>
  );
}
