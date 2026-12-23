"use client";

import { useMemo, useState } from "react";
import {
  ArrowRight,
  Baby,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  Gift,
  MapPin,
  Package,
  Search,
  X,
} from "lucide-react";
import { GENERO_LABELS, type GeneroEstoque } from "@/lib/domain/constants";
import {
  buildWhatsAppUrl,
  correspondeBuscaTexto,
  formatarTelefoneBR,
} from "@/lib/domain/normalizers";
import type { Tables } from "@/types/database.types";
import { Badge } from "@/components/ui/Badge";
import { Button, buttonClasses } from "@/components/ui/Button";
import { swissInputClass, swissSelectClass } from "@/components/ui/Field";
import type { BeneficiarioEntrega } from "./EntregaClient";

type StatusFilter = "todos" | "pendente" | "entregue";
type SortOrder = "senha" | "nome" | "entrega_recente";

interface SenhasCestasOverviewProps {
  beneficiarios: BeneficiarioEntrega[];
  profileNames: Record<string, string>;
  isAdmin: boolean;
  onOpenInPortaria: (ticketCode: string) => void;
}

interface CestaOverviewRow {
  family: BeneficiarioEntrega;
  cestas: Tables<"senhas">[];
  brinquedos: Tables<"senhas">[];
  esperasAtivas: Tables<"lista_espera">[];
  primaryCesta: Tables<"senhas">;
  primaryTicketNum: number;
  allCestasDelivered: boolean;
  latestDeliveredAt: string | null;
  latestActorName: string | null;
}

const OVERVIEW_DATE_FORMATTER = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "America/Sao_Paulo",
});

function formatDeliveryTimestamp(iso: string | null): string {
  if (!iso) return "—";
  return OVERVIEW_DATE_FORMATTER.format(new Date(iso)).replace(", ", " • ");
}

function parseTicketNumber(code: string): number {
  const num = Number.parseInt(code.replace(/^[A-Z]+/i, ""), 10);
  return Number.isNaN(num) ? Number.MAX_SAFE_INTEGER : num;
}

function buildPickupReminderMessage(
  family: BeneficiarioEntrega,
  cestasPendentes: Tables<"senhas">[],
  brinquedosPendentes: Tables<"senhas">[]
): string {
  const trimmed = family.nome_responsavel.trim();
  const firstName =
    trimmed && !trimmed.startsWith("[") ? trimmed.split(/\s+/)[0] : "";
  const greeting = firstName ? `Olá, ${firstName}!` : "Olá!";

  if (cestasPendentes.length === 0 && brinquedosPendentes.length === 0) {
    return `${greeting} Contato da equipe Natal Solidário Àdapo.`;
  }

  const codigos = [
    ...cestasPendentes.map((s) => s.numero_senha),
    ...brinquedosPendentes.map((s) => s.numero_senha),
  ].join(", ");

  return (
    `${greeting} Aqui é da equipe do Natal Solidário Àdapo. ` +
    `Estamos aguardando a sua vinda para a retirada referente à(s) senha(s) ${codigos}. ` +
    `Caso já esteja a caminho ou tenha algum imprevisto, por favor nos avise por aqui.`
  );
}

export function SenhasCestasOverview({
  beneficiarios,
  profileNames,
  isAdmin,
  onOpenInPortaria,
}: SenhasCestasOverviewProps) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("todos");
  const [regiaoFilter, setRegiaoFilter] = useState<string>("todas");
  const [sortBy, setSortBy] = useState<SortOrder>("senha");
  const [query, setQuery] = useState("");

  const { rows, stats, regioesDisponiveis } = useMemo(() => {
    const built: CestaOverviewRow[] = [];
    const regioesSet = new Set<string>();

    let totalCestasSenhas = 0;
    let cestasEntreguesSenhas = 0;
    let faltamBuscarFamilias = 0;
    let jaBuscaramFamilias = 0;
    let totalCriancasComCesta = 0;
    let totalBrinquedosVinculados = 0;

    for (const family of beneficiarios) {
      const cestas = family.senhas
        .filter((s) => s.tipo === "cesta" && s.status !== "cancelada")
        .sort(
          (a, b) =>
            parseTicketNumber(a.numero_senha) - parseTicketNumber(b.numero_senha)
        );

      if (cestas.length === 0) continue;

      const brinquedos = family.senhas
        .filter((s) => s.tipo === "brinquedo" && s.status !== "cancelada")
        .sort(
          (a, b) =>
            parseTicketNumber(a.numero_senha) - parseTicketNumber(b.numero_senha)
        );

      const esperasAtivas = family.lista_espera.filter(
        (w) => w.status === "aguardando"
      );

      totalCestasSenhas += cestas.length;
      cestasEntreguesSenhas += cestas.filter((s) => s.status === "entregue").length;
      totalCriancasComCesta += family.criancas.length;
      totalBrinquedosVinculados += brinquedos.length;

      if (family.regiao?.trim()) {
        regioesSet.add(family.regiao.trim());
      }

      const allCestasDelivered = cestas.every((s) => s.status === "entregue");
      if (allCestasDelivered) {
        jaBuscaramFamilias++;
      } else {
        faltamBuscarFamilias++;
      }

      const deliveredCestas = cestas
        .filter((s) => s.status === "entregue" && s.entregue_em)
        .sort(
          (a, b) =>
            new Date(b.entregue_em ?? 0).getTime() -
            new Date(a.entregue_em ?? 0).getTime()
        );
      const latestDelivered = deliveredCestas[0] ?? null;

      built.push({
        family,
        cestas,
        brinquedos,
        esperasAtivas,
        primaryCesta: cestas[0],
        primaryTicketNum: parseTicketNumber(cestas[0].numero_senha),
        allCestasDelivered,
        latestDeliveredAt: latestDelivered?.entregue_em ?? null,
        latestActorName: latestDelivered?.entregue_por
          ? profileNames[latestDelivered.entregue_por] ?? "Equipe"
          : null,
      });
    }

    const pctEntregue =
      totalCestasSenhas > 0
        ? Math.round((cestasEntreguesSenhas / totalCestasSenhas) * 100)
        : 0;

    return {
      rows: built,
      stats: {
        totalFamilias: built.length,
        totalCestasSenhas,
        cestasEntreguesSenhas,
        faltamBuscarFamilias,
        jaBuscaramFamilias,
        totalCriancasComCesta,
        totalBrinquedosVinculados,
        pctEntregue,
      },
      regioesDisponiveis: Array.from(regioesSet).sort((a, b) =>
        a.localeCompare(b, "pt-BR")
      ),
    };
  }, [beneficiarios, profileNames]);

  const filteredRows = useMemo(() => {
    const trimmed = query.trim();
    const out: Array<{ row: CestaOverviewRow; score: number }> = [];

    for (const row of rows) {
      if (statusFilter === "pendente" && row.allCestasDelivered) continue;
      if (statusFilter === "entregue" && !row.allCestasDelivered) continue;

      if (regiaoFilter === "sem_regiao" && row.family.regiao) continue;
      if (
        regiaoFilter !== "todas" &&
        regiaoFilter !== "sem_regiao" &&
        row.family.regiao !== regiaoFilter
      ) {
        continue;
      }

      if (!trimmed) {
        out.push({ row, score: 1 });
        continue;
      }

      const score = correspondeBuscaTexto(
        trimmed,
        [
          row.family.nome_responsavel,
          row.family.nome_conjuge,
          row.family.regiao,
          row.family.endereco,
          ...row.family.criancas.map((c) => c.nome),
          ...row.cestas.map((s) => s.numero_senha),
          ...row.brinquedos.map((s) => s.numero_senha),
        ],
        [row.family.contato, row.family.contato_secundario]
      );
      if (score > 0) {
        out.push({ row, score });
      }
    }

    out.sort((a, b) => {
      if (trimmed && b.score !== a.score) {
        return b.score - a.score;
      }
      if (sortBy === "nome") {
        return a.row.family.nome_responsavel.localeCompare(
          b.row.family.nome_responsavel,
          "pt-BR"
        );
      }
      if (sortBy === "entrega_recente") {
        const aTime = a.row.latestDeliveredAt
          ? new Date(a.row.latestDeliveredAt).getTime()
          : -1;
        const bTime = b.row.latestDeliveredAt
          ? new Date(b.row.latestDeliveredAt).getTime()
          : -1;
        if (aTime !== bTime) return bTime - aTime;
      }
      return (
        a.row.primaryTicketNum - b.row.primaryTicketNum ||
        a.row.family.nome_responsavel.localeCompare(
          b.row.family.nome_responsavel,
          "pt-BR"
        )
      );
    });

    return out.map((item) => item.row);
  }, [rows, statusFilter, regiaoFilter, query, sortBy]);

  function toggleStatusCard(target: StatusFilter) {
    setStatusFilter((prev) => (prev === target ? "todos" : target));
  }

  return (
    <div className="space-y-4">
      {/* KPIs Clicáveis de Acompanhamento Geral */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <button
          type="button"
          onClick={() => setStatusFilter("todos")}
          aria-pressed={statusFilter === "todos"}
          className={`min-h-[44px] rounded-2xl p-4 text-left transition-all card-contrast cursor-pointer ${
            statusFilter === "todos"
              ? "border-2 border-[var(--color-primary)] bg-[var(--color-primary-soft)] shadow-sm ring-2 ring-[var(--color-primary)]/20"
              : "border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)]"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Total com Senha [C]
            </span>
            <Package className="h-4 w-4 text-[var(--color-primary)] shrink-0" />
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="font-display text-3xl font-extrabold text-[var(--text-primary)] tabular-nums">
              {stats.totalFamilias}
            </span>
            <span className="text-xs font-semibold text-[var(--text-secondary)] tabular-nums">
              famílias ({stats.totalCestasSenhas} cestas)
            </span>
          </div>
          <p className="mt-1 text-xs text-[var(--text-secondary)] tabular-nums">
            {stats.totalCriancasComCesta} crianças • {stats.totalBrinquedosVinculados}{" "}
            brinquedo(s) [B]
          </p>
        </button>

        <button
          type="button"
          onClick={() => toggleStatusCard("pendente")}
          aria-pressed={statusFilter === "pendente"}
          className={`min-h-[44px] rounded-2xl p-4 text-left transition-all card-contrast cursor-pointer ${
            statusFilter === "pendente"
              ? "border-2 border-amber-600 bg-[var(--color-warning-soft)] shadow-sm ring-2 ring-amber-500/30"
              : "border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:border-amber-500/50"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--raw-marrom)] dark:text-[var(--raw-amarelo)]">
              Faltam Buscar
            </span>
            <Clock className="h-4 w-4 text-amber-600 dark:text-[var(--raw-amarelo)] shrink-0" />
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="font-display text-3xl font-extrabold text-[var(--text-primary)] tabular-nums">
              {stats.faltamBuscarFamilias}
            </span>
            <span className="text-xs font-semibold text-[var(--text-secondary)]">
              famílias aguardando
            </span>
          </div>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Clique para filtrar quem ainda falta retirar
          </p>
        </button>

        <button
          type="button"
          onClick={() => toggleStatusCard("entregue")}
          aria-pressed={statusFilter === "entregue"}
          className={`min-h-[44px] rounded-2xl p-4 text-left transition-all card-contrast cursor-pointer ${
            statusFilter === "entregue"
              ? "border-2 border-[var(--color-success)] bg-[var(--color-success-soft)] shadow-sm ring-2 ring-[var(--color-success)]/25"
              : "border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:border-[var(--color-success)]/50"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-success)]">
              Já Buscaram
            </span>
            <CheckCircle2 className="h-4 w-4 text-[var(--color-success)] shrink-0" />
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="font-display text-3xl font-extrabold text-[var(--text-primary)] tabular-nums">
              {stats.jaBuscaramFamilias}
            </span>
            <span className="text-xs font-bold text-[var(--color-success)] tabular-nums">
              {stats.pctEntregue}% entregues
            </span>
          </div>
          <p className="mt-1 text-xs text-[var(--text-secondary)] tabular-nums">
            {stats.cestasEntreguesSenhas} de {stats.totalCestasSenhas} cestas retiradas
          </p>
        </button>
      </div>

      {/* Barra de Filtros, Busca e Ordenação */}
      <section
        aria-label="Filtros do mapa de senhas de cestas"
        className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-4 shadow-[var(--shadow-card)] card-contrast space-y-3"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Filtrar status de retirada"
            className="grid grid-cols-3 sm:inline-flex w-full sm:w-auto rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] p-1 text-xs font-bold gap-1 sm:gap-0"
          >
            {(
              [
                { id: "todos", label: `Todas (${stats.totalFamilias})` },
                { id: "pendente", label: `Faltam (${stats.faltamBuscarFamilias})` },
                { id: "entregue", label: `Entregues (${stats.jaBuscaramFamilias})` },
              ] as const
            ).map((opt) => {
              const active = statusFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setStatusFilter(opt.id)}
                  className={`min-h-[44px] sm:min-h-[34px] rounded-xl px-3 py-1.5 sm:py-1 inline-flex items-center justify-center gap-1 transition cursor-pointer ${
                    active
                      ? "bg-[var(--text-primary)] text-[var(--bg-elevated)] shadow-2xs"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {active && <Check className="h-3 w-3 shrink-0" />}
                  <span className="truncate tabular-nums">{opt.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 flex-1 lg:max-w-2xl">
            <div className="relative flex-1 min-w-0">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="Buscar por senha, família, criança ou telefone"
                placeholder="Buscar senha (C10, B5), família ou criança..."
                className={`${swissInputClass} pl-10 pr-9`}
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Limpar busca"
                  className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-8 w-8 items-center justify-center rounded-full text-[var(--text-muted)] hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <select
              aria-label="Filtrar por região"
              value={regiaoFilter}
              onChange={(e) => setRegiaoFilter(e.target.value)}
              className={`${swissSelectClass} sm:w-44`}
            >
              <option value="todas">Todas regiões</option>
              <option value="sem_regiao">Sem região</option>
              {regioesDisponiveis.map((reg) => (
                <option key={reg} value={reg}>
                  {reg}
                </option>
              ))}
            </select>

            <select
              aria-label="Ordenar lista de senhas"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOrder)}
              className={`${swissSelectClass} sm:w-48`}
            >
              <option value="senha">Ordem: Senha (C1, C2...)</option>
              <option value="nome">Ordem: Nome (A–Z)</option>
              <option value="entrega_recente">Ordem: Entregas recentes</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)] tabular-nums">
          <span>
            Exibindo <strong className="text-[var(--text-primary)]">{filteredRows.length}</strong>{" "}
            de {stats.totalFamilias} famílias com senha de cesta
          </span>
          {(statusFilter !== "todos" || regiaoFilter !== "todas" || query.trim() !== "") && (
            <button
              type="button"
              onClick={() => {
                setStatusFilter("todos");
                setRegiaoFilter("todas");
                setQuery("");
              }}
              className="font-bold text-[var(--color-primary)] hover:underline cursor-pointer"
            >
              Limpar filtros
            </button>
          )}
        </div>
      </section>

      {/* Lista Geral: Família + Cestas + Crianças & Brinquedos */}
      <section
        aria-label="Lista de famílias com senhas de cesta"
        className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elevated)] shadow-[var(--shadow-card)] card-contrast overflow-hidden"
      >
        {filteredRows.length === 0 ? (
          <div className="p-8 text-center text-sm text-[var(--text-secondary)]">
            Nenhuma senha encontrada para os filtros selecionados.
          </div>
        ) : (
          <ul className="divide-y divide-[var(--border-default)]">
            {filteredRows.map((row) => {
              const {
                family,
                cestas,
                brinquedos,
                esperasAtivas,
                primaryCesta,
                allCestasDelivered,
                latestDeliveredAt,
                latestActorName,
              } = row;

              const cestasPendentes = cestas.filter(
                (s) => s.status === "senha_entregue"
              );
              const brinquedosPendentes = brinquedos.filter(
                (s) => s.status === "senha_entregue"
              );
              const hasValidPhone = Boolean(
                family.contato && family.contato.length >= 10
              );

              const orphanBrinquedos = brinquedos.filter(
                (b) => !family.criancas.some((c) => c.id === b.crianca_id)
              );

              return (
                <li
                  key={family.id}
                  className={`p-4 sm:p-5 transition ${
                    allCestasDelivered
                      ? "bg-[var(--color-success-soft)]/25 hover:bg-[var(--color-success-soft)]/40"
                      : "hover:bg-[var(--bg-secondary)]/45"
                  }`}
                >
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                    {/* Bloco Principal: Senhas [C], Família e Crianças */}
                    <div className="min-w-0 flex-1 space-y-3">
                      <div className="flex flex-wrap items-center gap-2">
                        {cestas.map((sc) => {
                          const isDelivered = sc.status === "entregue";
                          return (
                            <span
                              key={sc.id}
                              className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 font-mono-data text-sm font-extrabold tabular-nums ${
                                isDelivered
                                  ? "border-[var(--color-success)]/40 bg-[var(--color-success)] text-white"
                                  : "border-amber-500/50 bg-[var(--color-warning-soft)] text-[var(--raw-marrom)] dark:text-[var(--raw-amarelo)]"
                              }`}
                            >
                              {isDelivered ? (
                                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                              ) : (
                                <Clock className="h-3.5 w-3.5 shrink-0" />
                              )}
                              {sc.numero_senha}
                            </span>
                          );
                        })}

                        <Badge tone={allCestasDelivered ? "success" : "warning"}>
                          {allCestasDelivered ? "Já buscou" : "Falta buscar"}
                        </Badge>

                        {cestas.length > 1 && (
                          <Badge tone="neutral">{cestas.length} cestas</Badge>
                        )}

                        {family.regiao && (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-secondary)]">
                            <MapPin className="h-3.5 w-3.5 text-[var(--color-primary)] shrink-0" />
                            {family.regiao}
                          </span>
                        )}
                      </div>

                      <div>
                        <h3 className="font-display text-base sm:text-lg font-extrabold text-[var(--text-primary)] leading-snug">
                          {family.nome_responsavel}
                        </h3>

                        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--text-secondary)] tabular-nums">
                          {family.nome_conjuge && (
                            <span>
                              Cônjuge:{" "}
                              <strong className="text-[var(--text-primary)]">
                                {family.nome_conjuge}
                              </strong>
                            </span>
                          )}
                          <span>{formatarTelefoneBR(family.contato)}</span>
                          {family.endereco && <span>{family.endereco}</span>}
                        </div>

                        {latestDeliveredAt && (
                          <p className="mt-1 text-xs font-medium text-[var(--color-success)] tabular-nums">
                            Retirada confirmada em{" "}
                            <strong>{formatDeliveryTimestamp(latestDeliveredAt)}</strong>
                            {latestActorName ? ` por ${latestActorName}` : ""}
                          </p>
                        )}
                      </div>

                      {/* Crianças da Família + Senhas [B] ou Espera */}
                      <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/65 p-3 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                          <span className="inline-flex items-center gap-1.5">
                            <Baby className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                            Crianças da família ({family.criancas.length})
                          </span>
                          {brinquedos.length > 0 && (
                            <span className="inline-flex items-center gap-1 text-[var(--text-secondary)] tabular-nums">
                              <Gift className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                              {brinquedos.filter((b) => b.status === "entregue").length}/
                              {brinquedos.length} brinquedo(s) entregue(s)
                            </span>
                          )}
                        </div>

                        {family.criancas.length === 0 ? (
                          <p className="text-xs text-[var(--text-muted)]">
                            Sem crianças cadastradas nesta família.
                          </p>
                        ) : (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {family.criancas.map((child) => {
                              const toyTicket = brinquedos.find(
                                (b) => b.crianca_id === child.id
                              );
                              const childWait = esperasAtivas.find(
                                (w) => w.crianca_id === child.id && w.tipo === "brinquedo"
                              );
                              const genLabel = child.genero
                                ? GENERO_LABELS[child.genero as GeneroEstoque] ??
                                  child.genero
                                : null;

                              return (
                                <div
                                  key={child.id}
                                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] px-3 py-2 text-xs"
                                >
                                  <div className="min-w-0">
                                    <p className="font-bold text-[var(--text-primary)] truncate">
                                      {child.nome}
                                    </p>
                                    <p className="text-[11px] text-[var(--text-secondary)] tabular-nums">
                                      {child.idade !== null ? `${child.idade}a` : "Idade n/i"}
                                      {child.faixa_etaria ? ` (${child.faixa_etaria})` : ""}
                                      {genLabel ? ` • ${genLabel}` : ""}
                                    </p>
                                  </div>

                                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                                    {child.necessidade_especial?.trim() && (
                                      <Badge tone="warning">Prioridade</Badge>
                                    )}
                                    {toyTicket ? (
                                      <Badge
                                        tone={
                                          toyTicket.status === "entregue"
                                            ? "pine"
                                            : "crimson"
                                        }
                                      >
                                        {toyTicket.numero_senha}{" "}
                                        {toyTicket.status === "entregue"
                                          ? "• Entregue"
                                          : "• Falta buscar"}
                                      </Badge>
                                    ) : childWait ? (
                                      <Badge tone="warning">Espera brinquedo</Badge>
                                    ) : (
                                      <Badge tone="neutral">Sem senha B</Badge>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {orphanBrinquedos.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1.5 pt-1 text-xs">
                            <span className="text-[var(--text-secondary)]">
                              Brinquedos avulsos:
                            </span>
                            {orphanBrinquedos.map((ob) => (
                              <Badge
                                key={ob.id}
                                tone={ob.status === "entregue" ? "pine" : "crimson"}
                              >
                                {ob.numero_senha}{" "}
                                {ob.status === "entregue" ? "• Entregue" : "• Pendente"}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Ações Rápidas (WhatsApp + Conferir na Portaria) */}
                    <div className="flex flex-wrap lg:flex-col items-stretch sm:items-center lg:items-end justify-end gap-2 shrink-0">
                      {hasValidPhone && (
                        <a
                          href={buildWhatsAppUrl(
                            family.contato!,
                            buildPickupReminderMessage(
                              family,
                              cestasPendentes,
                              brinquedosPendentes
                            )
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={
                            allCestasDelivered
                              ? `Abrir WhatsApp de ${family.nome_responsavel}`
                              : `Enviar lembrete de retirada no WhatsApp para ${family.nome_responsavel}`
                          }
                          className={buttonClasses("secondary", "sm")}
                        >
                          <ExternalLink className="h-3.5 w-3.5 text-[var(--color-success)]" />
                          {allCestasDelivered ? "WhatsApp" : "Avisar no Zap"}
                        </a>
                      )}

                      <Button
                        type="button"
                        variant={!allCestasDelivered && isAdmin ? "pine" : "secondary"}
                        size="sm"
                        onClick={() => onOpenInPortaria(primaryCesta.numero_senha)}
                      >
                        <span>
                          {!allCestasDelivered && isAdmin
                            ? `Conferir ${primaryCesta.numero_senha}`
                            : `Ver ${primaryCesta.numero_senha}`}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
