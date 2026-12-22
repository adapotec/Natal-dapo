"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Gift,
  MapPin,
  Package,
  QrCode,
  Users,
} from "lucide-react";
import { Alert } from "@/components/ui/Alert";
import { buttonClasses } from "@/components/ui/Button";
import { TopbarSlot } from "@/components/layout/HeaderSlotContext";
import {
  DashboardActivityLogs,
  type ActivityLogItem,
} from "./DashboardActivityLogs";

export interface FunnelItem {
  id: string;
  label: string;
  hint: string;
  count: number;
  pct: number;
  tone: "primary" | "success" | "warning" | "danger" | "neutral";
  href: string;
}

export interface RegionStat {
  nome: string;
  total: number;
  comSenha: number;
  pct: number;
}

export interface ToyBandStat {
  faixa: "0-5" | "6-10" | "11-17";
  feminino: { disponivel: number; arrecadado: number; usadas: number };
  masculino: { disponivel: number; arrecadado: number; usadas: number };
  unissex: { disponivel: number; arrecadado: number; usadas: number };
}

export interface DashboardData {
  edicaoId: string;
  edicaoTitulo: string;
  localRetirada: string;
  horarioRetirada: string;
  totalFamilias: number;
  familiasComCesta: number;
  metaCestas: number;
  cestas: { arrecadado: number; usadas: number; disponivel: number };
  brinquedos: { arrecadado: number; usadas: number; disponivel: number };
  entregasConfirmadas: number;
  aguardandoPortaria: number;
  senhasAtivasTotal: number;
  esperaTotal: number;
  pendenciasCount: number;
  funnel: FunnelItem[];
  regioes: RegionStat[];
  toyBands: ToyBandStat[];
  initialLogs: ActivityLogItem[];
  initialHasMoreLogs: boolean;
}

function CircularProgress({
  pct,
  color,
}: {
  pct: number;
  color: string;
}) {
  const clamped = Math.max(0, Math.min(100, pct));
  const radius = 14;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <svg
      width="34"
      height="34"
      viewBox="0 0 36 36"
      aria-hidden="true"
      className="shrink-0 -rotate-90"
    >
      <circle
        cx="18"
        cy="18"
        r={radius}
        fill="none"
        stroke="var(--border-default)"
        strokeWidth="3.5"
      />
      <circle
        cx="18"
        cy="18"
        r={radius}
        fill="none"
        stroke={color}
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
      />
    </svg>
  );
}

const TONE_COLOR: Record<FunnelItem["tone"], string> = {
  primary: "var(--color-primary)",
  success: "var(--color-success)",
  warning: "#D97706",
  danger: "var(--color-danger)",
  neutral: "var(--text-secondary)",
};

export function DashboardAnalyticsClient({
  data,
  accessDenied = false,
}: {
  data: DashboardData;
  accessDenied?: boolean;
}) {
  const [dismissAccessAlert, setDismissAccessAlert] = useState(false);
  const [breakdownTab, setBreakdownTab] = useState<"etapas" | "territorios">("etapas");
  const [toyViewMode, setToyViewMode] = useState<"disponivel" | "arrecadado">(
    "disponivel"
  );

  const metaPct =
    data.metaCestas > 0
      ? Math.min(100, Math.round((data.cestas.arrecadado / data.metaCestas) * 100))
      : 0;
  const cestasUsoPct =
    data.cestas.arrecadado > 0
      ? Math.round((data.cestas.usadas / data.cestas.arrecadado) * 100)
      : 0;
  const brinquedosUsoPct =
    data.brinquedos.arrecadado > 0
      ? Math.round((data.brinquedos.usadas / data.brinquedos.arrecadado) * 100)
      : 0;
  const entregasPct =
    data.senhasAtivasTotal > 0
      ? Math.round((data.entregasConfirmadas / data.senhasAtivasTotal) * 100)
      : 0;

  const toySumByBand = data.toyBands.map((band) => {
    const fem = band.feminino[toyViewMode];
    const masc = band.masculino[toyViewMode];
    const uni = band.unissex[toyViewMode];
    return {
      faixa: band.faixa,
      fem,
      masc,
      uni,
      total: fem + masc + uni,
    };
  });
  const toyGrandTotal = toySumByBand.reduce((acc, b) => acc + b.total, 0);

  return (
    <div className="space-y-6">
      <TopbarSlot
        subtitle="Indicadores gerais do Projeto"
        actions={
          <div className="grid grid-cols-2 sm:flex w-full sm:w-auto items-center gap-2">
            <Link
              href="/app/beneficiarios"
              aria-label="Abrir lista unificada de famílias e contato"
              className={buttonClasses("secondary", "sm")}
            >
              <Users className="h-3.5 w-3.5 shrink-0" />
              <span>Famílias</span>
            </Link>
            <Link
              href="/app/entrega"
              aria-label="Ir para Entrega de cestas"
              className={buttonClasses("primary", "sm")}
            >
              <QrCode className="h-3.5 w-3.5 shrink-0" />
              <span>Entrega de cestas</span>
            </Link>
          </div>
        }
      />

      {accessDenied && !dismissAccessAlert && (
        <Alert
          variant="warning"
          title="Acesso restrito a Administradores"
          onClose={() => setDismissAccessAlert(true)}
        >
          Seu perfil de Voluntário permite consultar dados e logs de entregas, editar
          cadastros de famílias e crianças, realizar chamamento e incluir na Lista de
          Espera. Confirmação de entregas, vinculação de senhas, estoque e configurações
          são exclusivos de Administradores.
        </Alert>
      )}

      {/* Painel Principal Consolidado (Meta + 3 Macro KPIs estilo Halo Lab) */}
      <section
        aria-label="Resumo executivo da campanha"
        className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-6 sm:p-7 shadow-[var(--shadow-card)] card-contrast space-y-7"
      >
        {/* Banda 1: Hero Métrica-Âncora + Barra de Meta */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-4 space-y-1">
            <div className="flex items-baseline gap-2.5">
              <span className="font-display text-5xl sm:text-6xl font-extrabold tracking-tight text-[var(--text-primary)] tabular-nums">
                {data.familiasComCesta}
              </span>
              <span className="text-sm font-semibold text-[var(--text-secondary)] tabular-nums">
                / {data.totalFamilias} famílias
              </span>
            </div>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
              famílias com cesta vinculada nesta edição
            </p>
          </div>

          <div className="lg:col-span-8 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
              <span className="font-medium text-[var(--text-secondary)]">
                <strong className="font-bold text-[var(--color-success)] tabular-nums">
                  {metaPct}%
                </strong>{" "}
                da meta de {data.metaCestas} cestas arrecadadas
              </span>
              <span className="text-xs font-semibold text-[var(--text-muted)] tabular-nums">
                {data.cestas.arrecadado} arrecadadas • {data.cestas.disponivel} livres
              </span>
            </div>

            <div className="relative h-10 w-full rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-default)] overflow-hidden p-1">
              <div
                className="relative h-full rounded-xl transition-all duration-500"
                style={{
                  width: `${Math.max(metaPct, data.cestas.arrecadado > 0 ? 6 : 0)}%`,
                  background:
                    "linear-gradient(90deg, #F2632D 0%, #F9C859 52%, #1C9C82 100%)",
                }}
              >
                <span
                  aria-hidden="true"
                  className="absolute right-0 top-0.5 bottom-0.5 w-1 rounded-full bg-[var(--text-primary)]"
                />
              </div>
              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 rounded-xl bg-[#2B2118]/85 px-2.5 py-0.5 text-[11px] font-bold text-white shadow-2xs tabular-nums">
                {data.cestas.arrecadado} cestas
              </span>
            </div>
          </div>
        </div>

        <div className="border-t border-[var(--border-default)]" />

        {/* Banda 2: 3 KPIs Executivos Limpos */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:divide-x md:divide-[var(--border-default)]">
          <div className="space-y-1.5 md:pr-6">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[var(--text-secondary)]">
                Cestas Disponíveis
              </span>
              <Package className="h-4 w-4 text-[var(--color-success)]" />
            </div>
            <div className="flex flex-wrap items-baseline gap-3">
              <span className="inline-flex items-center gap-1 font-display text-3xl font-extrabold text-[var(--text-primary)] tabular-nums">
                {data.cestas.disponivel}
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-success)] tabular-nums">
                <ArrowUpRight className="h-3.5 w-3.5" />
                {cestasUsoPct}% alocadas ({data.cestas.usadas}/{data.cestas.arrecadado})
              </span>
            </div>
          </div>

          <div className="space-y-1.5 md:px-6">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[var(--text-secondary)]">
                Brinquedos Disponíveis
              </span>
              <Gift className="h-4 w-4 text-[var(--color-primary)]" />
            </div>
            <div className="flex flex-wrap items-baseline gap-3">
              <span className="font-display text-3xl font-extrabold text-[var(--text-primary)] tabular-nums">
                {data.brinquedos.disponivel}
              </span>
              <span
                className={`inline-flex items-center gap-1 text-xs font-semibold tabular-nums ${
                  data.brinquedos.disponivel > 0
                    ? "text-[var(--color-primary)]"
                    : "text-[var(--color-danger)]"
                }`}
              >
                {data.brinquedos.disponivel > 0 ? (
                  <ArrowUpRight className="h-3.5 w-3.5" />
                ) : (
                  <ArrowDownRight className="h-3.5 w-3.5" />
                )}
                {brinquedosUsoPct}% alocados ({data.brinquedos.usadas}/
                {data.brinquedos.arrecadado})
              </span>
            </div>
          </div>

          <div className="space-y-1.5 md:pl-6">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[var(--text-secondary)]">
                Entregas de Cestas e Brinquedos
              </span>
              <CheckCircle2 className="h-4 w-4 text-[var(--color-success)]" />
            </div>
            <div className="flex flex-wrap items-baseline gap-3">
              <span className="font-display text-3xl font-extrabold text-[var(--text-primary)] tabular-nums">
                {entregasPct}%
              </span>
              <span className="text-xs font-semibold text-[var(--text-secondary)] tabular-nums">
                {data.entregasConfirmadas} entregues • {data.aguardandoPortaria} na
                portaria
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Banda 3: Grid Analítico Assimétrico (Funil/Territórios + Brinquedos por Faixa) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Esquerda: Funil & Territórios */}
        <section
          aria-label="Funil operacional e distribuição por região"
          className="lg:col-span-7 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-5 sm:p-6 shadow-[var(--shadow-card)] card-contrast space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base sm:text-lg font-extrabold text-[var(--text-primary)]">
                Acompanhamento de Famílias
              </h2>
              <p className="text-xs text-[var(--text-secondary)] tabular-nums">
                {data.totalFamilias} cadastradas • {data.pendenciasCount} com pendências •{" "}
                {data.esperaTotal} em fila de espera
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Modo de visualização do acompanhamento"
              className="grid grid-cols-2 sm:inline-flex w-full sm:w-auto rounded-full border border-[var(--border-default)] bg-[var(--bg-secondary)] p-1 text-xs font-semibold"
            >
              <button
                type="button"
                role="tab"
                aria-selected={breakdownTab === "etapas"}
                onClick={() => setBreakdownTab("etapas")}
                className={`min-h-[40px] sm:min-h-0 rounded-full px-3.5 py-1.5 transition cursor-pointer ${
                  breakdownTab === "etapas"
                    ? "bg-[var(--text-primary)] text-[var(--bg-elevated)] shadow-2xs"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                Etapas
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={breakdownTab === "territorios"}
                onClick={() => setBreakdownTab("territorios")}
                className={`min-h-[40px] sm:min-h-0 rounded-full px-3.5 py-1.5 transition cursor-pointer ${
                  breakdownTab === "territorios"
                    ? "bg-[var(--text-primary)] text-[var(--bg-elevated)] shadow-2xs"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                Territórios
              </button>
            </div>
          </div>

          {breakdownTab === "etapas" ? (
            <div className="divide-y divide-[var(--border-default)]">
              {data.funnel.map((item) => (
                <Link
                  key={item.id}
                  href={item.href}
                  aria-label={`${item.label}: ${item.count} registros (${item.pct}%)`}
                  className="group flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-3 py-3.5 first:pt-1 last:pb-1 hover:bg-[var(--bg-secondary)]/50 rounded-xl px-2 -mx-2 transition"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-[var(--text-primary)] group-hover:text-[var(--color-primary)] transition leading-snug sm:truncate">
                      {item.label}
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--text-secondary)] leading-relaxed sm:truncate">
                      {item.hint}
                    </p>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pt-0.5 sm:pt-0">
                    <span className="font-display text-lg sm:text-base font-extrabold text-[var(--text-primary)] tabular-nums">
                      {item.count}{" "}
                      <span className="sm:hidden text-xs font-medium text-[var(--text-muted)]">
                        registros
                      </span>
                    </span>
                    <div className="flex items-center gap-2 sm:w-20 justify-end">
                      <CircularProgress pct={item.pct} color={TONE_COLOR[item.tone]} />
                      <span className="text-xs font-bold text-[var(--text-secondary)] tabular-nums sm:w-9 text-right">
                        {item.pct}%
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="space-y-3 pt-1">
              {data.regioes.length === 0 ? (
                <p className="text-xs text-[var(--text-secondary)] py-4">
                  Nenhuma região registrada nos cadastros desta edição.
                </p>
              ) : (
                data.regioes.map((reg) => (
                  <div key={reg.nome} className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs">
                      <span className="font-bold text-[var(--text-primary)] inline-flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                        {reg.nome}
                      </span>
                      <span className="text-[var(--text-secondary)] tabular-nums">
                        <strong className="text-[var(--text-primary)]">
                          {reg.comSenha}
                        </strong>{" "}
                        com senha de {reg.total} ({reg.pct}%)
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[var(--bg-secondary)] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[var(--color-primary)] transition-all duration-300"
                        style={{ width: `${reg.pct}%` }}
                      />
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </section>

        {/* Direita: Distribuição Visual de Brinquedos */}
        <section
          aria-label="Distribuição de brinquedos por faixa etária e gênero"
          className="lg:col-span-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-5 sm:p-6 shadow-[var(--shadow-card)] card-contrast space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base sm:text-lg font-extrabold text-[var(--text-primary)]">
                Brinquedos por Faixa
              </h2>
              <p className="text-xs text-[var(--text-secondary)] tabular-nums">
                Total {toyViewMode === "disponivel" ? "disponível" : "arrecadado"}:{" "}
                <strong className="text-[var(--text-primary)]">{toyGrandTotal}</strong>
              </p>
            </div>

            <div className="inline-flex rounded-full border border-[var(--border-default)] bg-[var(--bg-secondary)] p-1 text-xs font-semibold">
              <button
                type="button"
                aria-label="Exibir brinquedos disponíveis"
                onClick={() => setToyViewMode("disponivel")}
                className={`min-h-[38px] sm:min-h-0 rounded-full px-3.5 py-1.5 sm:py-1 transition cursor-pointer ${
                  toyViewMode === "disponivel"
                    ? "bg-[var(--text-primary)] text-[var(--bg-elevated)]"
                    : "text-[var(--text-secondary)]"
                }`}
              >
                Livres
              </button>
              <button
                type="button"
                aria-label="Exibir total arrecadado de brinquedos"
                onClick={() => setToyViewMode("arrecadado")}
                className={`min-h-[38px] sm:min-h-0 rounded-full px-3.5 py-1.5 sm:py-1 transition cursor-pointer ${
                  toyViewMode === "arrecadado"
                    ? "bg-[var(--text-primary)] text-[var(--bg-elevated)]"
                    : "text-[var(--text-secondary)]"
                }`}
              >
                Total
              </button>
            </div>
          </div>

          {/* Mini Cards Visuais por Faixa */}
          <div className="space-y-4">
            {toySumByBand.map((b) => {
              const share =
                toyGrandTotal > 0 ? Math.round((b.total / toyGrandTotal) * 100) : 0;
              const femW = b.total > 0 ? (b.fem / b.total) * 100 : 0;
              const mascW = b.total > 0 ? (b.masc / b.total) * 100 : 0;
              const uniW = b.total > 0 ? (b.uni / b.total) * 100 : 0;

              return (
                <div
                  key={b.faixa}
                  className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/65 p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[var(--text-primary)]">
                      {b.faixa} anos
                    </span>
                    <span className="font-display font-extrabold text-sm text-[var(--text-primary)] tabular-nums">
                      {b.total}{" "}
                      <span className="text-[11px] font-medium text-[var(--text-muted)]">
                        ({share}%)
                      </span>
                    </span>
                  </div>

                  <div className="h-2.5 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden flex">
                    {femW > 0 && (
                      <div
                        className="h-full bg-[var(--color-primary)]"
                        style={{ width: `${femW}%` }}
                        title={`Feminino: ${b.fem}`}
                      />
                    )}
                    {mascW > 0 && (
                      <div
                        className="h-full bg-[var(--color-success)]"
                        style={{ width: `${mascW}%` }}
                        title={`Masculino: ${b.masc}`}
                      />
                    )}
                    {uniW > 0 && (
                      <div
                        className="h-full bg-[var(--raw-amarelo)]"
                        style={{ width: `${uniW}%` }}
                        title={`Unissex: ${b.uni}`}
                      />
                    )}
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)] tabular-nums">
                    <span>Fem: {b.fem}</span>
                    <span>Masc: {b.masc}</span>
                    <span>Uni: {b.uni}</span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-1 flex items-center justify-between text-[11px] text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5" />
              Unissex atua como reserva por faixa
            </span>
            <Link
              href="/app/estoque"
              aria-label="Abrir página de estoque natalino"
              className="font-bold text-[var(--color-primary)] hover:underline"
            >
              Ver estoque
            </Link>
          </div>
        </section>
      </div>

      {/* Banda 4: Histórico Unificado de Movimentações */}
      <DashboardActivityLogs
        edicaoId={data.edicaoId}
        initialLogs={data.initialLogs}
        initialHasMore={data.initialHasMoreLogs}
      />
    </div>
  );
}
