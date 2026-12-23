"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  AlertOctagon,
  CheckCircle2,
  CheckSquare,
  ClipboardList,
  Gift,
  History,
  KeyRound,
  Package,
  Search,
  Square,
  UserCheck,
  XCircle,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { GENERO_LABELS, type GeneroEstoque } from "@/lib/domain/constants";
import {
  correspondeBuscaTexto,
  detectarTipoSenha,
  formatarTelefoneBR,
  normalizarNumeroSenha,
  traduzirErroRpc,
} from "@/lib/domain/normalizers";
import type { Tables } from "@/types/database.types";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { FieldLabel, swissInputClass, swissTextareaClass } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { TopbarSlot } from "@/components/layout/HeaderSlotContext";
import {
  ProgressStepper,
  type StepItem,
} from "@/components/ui/ProgressStepper";
import { TicketStub } from "@/components/ui/TicketStub";
import { DeliveryProgressBar } from "./DeliveryProgressBar";
import { SenhasCestasOverview } from "./SenhasCestasOverview";

export type BeneficiarioEntrega = Tables<"beneficiarios"> & {
  criancas: Tables<"criancas">[];
  senhas: Tables<"senhas">[];
  lista_espera: Tables<"lista_espera">[];
};

interface EntregaClientProps {
  edicaoTitulo: string;
  isAdmin: boolean;
  beneficiarios: BeneficiarioEntrega[];
  profileNames: Record<string, string>;
}

function formatDateTimeBR(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function findTicketMatch(
  beneficiarios: BeneficiarioEntrega[],
  ticketCode: string
): { family: BeneficiarioEntrega; ticket: Tables<"senhas"> } | null {
  let cancelledMatch: {
    family: BeneficiarioEntrega;
    ticket: Tables<"senhas">;
  } | null = null;

  for (const family of beneficiarios) {
    for (const ticket of family.senhas) {
      if (ticket.numero_senha === ticketCode) {
        if (ticket.status !== "cancelada") {
          return { family, ticket };
        }
        cancelledMatch = { family, ticket };
      }
    }
  }
  return cancelledMatch;
}

export function EntregaClient({
  edicaoTitulo,
  isAdmin,
  beneficiarios,
  profileNames,
}: EntregaClientProps) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);

  const [freshFamilies, setFreshFamilies] = useState<
    Record<string, BeneficiarioEntrega>
  >({});

  const mergedBeneficiarios = useMemo(() => {
    if (Object.keys(freshFamilies).length === 0) return beneficiarios;
    return beneficiarios.map((b) => freshFamilies[b.id] ?? b);
  }, [beneficiarios, freshFamilies]);

  const [mode, setMode] = useState<"senha" | "geral" | "perdida">("senha");
  const [prefix, setPrefix] = useState<"cesta" | "brinquedo">("cesta");
  const [ticketQuery, setTicketQuery] = useState("");
  const [nameQuery, setNameQuery] = useState("");
  const [selectedFamilyId, setSelectedFamilyId] = useState<string | null>(null);
  const [selectedTicketIds, setSelectedTicketIds] = useState<string[]>([]);
  const [justConfirmedTicketIds, setJustConfirmedTicketIds] = useState<string[]>([]);
  const [observacao, setObservacao] = useState("");

  const [cancelingTicket, setCancelingTicket] = useState<Tables<"senhas"> | null>(
    null
  );
  const [cancelReason, setCancelReason] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "error" | "success";
    message: string;
  } | null>(null);

  const metrics = useMemo(() => {
    let cestasVinculadas = 0;
    let cestasEntregues = 0;
    let brinquedosVinculados = 0;
    let brinquedosEntregues = 0;

    for (const b of mergedBeneficiarios) {
      for (const s of b.senhas) {
        if (s.status === "cancelada") continue;
        if (s.tipo === "cesta") {
          cestasVinculadas++;
          if (s.status === "entregue") cestasEntregues++;
        } else {
          brinquedosVinculados++;
          if (s.status === "entregue") brinquedosEntregues++;
        }
      }
    }
    return {
      cestasVinculadas,
      cestasEntregues,
      brinquedosVinculados,
      brinquedosEntregues,
    };
  }, [mergedBeneficiarios]);

  const resolvedTicketCode = useMemo(() => {
    const trimmed = ticketQuery.trim();
    if (!trimmed) return null;
    const detected = detectarTipoSenha(trimmed);
    if (detected.tipo) return detected.codigo;
    return normalizarNumeroSenha(trimmed, prefix);
  }, [ticketQuery, prefix]);

  const ticketMatch = useMemo(() => {
    if (mode !== "senha" || !resolvedTicketCode) return null;
    return findTicketMatch(mergedBeneficiarios, resolvedTicketCode);
  }, [mode, resolvedTicketCode, mergedBeneficiarios]);

  const nameMatches = useMemo(() => {
    if (mode !== "perdida") return [];
    const q = nameQuery.trim();
    if (q.length < 2) return [];
    return mergedBeneficiarios
      .map((b) => {
        const hasTickets = b.senhas.some((s) => s.status !== "cancelada");
        if (!hasTickets) return { item: b, score: 0 };
        const score = correspondeBuscaTexto(
          q,
          [b.nome_responsavel, b.nome_conjuge],
          [b.contato, b.contato_secundario]
        );
        return { item: b, score };
      })
      .filter((entry) => entry.score > 0)
      .sort(
        (a, b) =>
          b.score - a.score ||
          a.item.nome_responsavel.localeCompare(b.item.nome_responsavel, "pt-BR")
      )
      .slice(0, 12)
      .map((entry) => entry.item);
  }, [mode, nameQuery, mergedBeneficiarios]);

  const activeFamily = useMemo(() => {
    if (mode === "geral") return null;
    if (mode === "senha") {
      return ticketMatch?.family ?? null;
    }
    if (!selectedFamilyId) return null;
    return mergedBeneficiarios.find((b) => b.id === selectedFamilyId) ?? null;
  }, [mode, ticketMatch, selectedFamilyId, mergedBeneficiarios]);

  const activeMatchedTicket = mode === "senha" ? ticketMatch?.ticket ?? null : null;

  async function refreshFamilyFromDb(beneficiarioId: string) {
    const { data } = await supabase
      .from("beneficiarios")
      .select("*, criancas(*), senhas(*), lista_espera(*)")
      .eq("id", beneficiarioId)
      .single();

    if (data) {
      setFreshFamilies((prev) => ({
        ...prev,
        [beneficiarioId]: data as unknown as BeneficiarioEntrega,
      }));
    }
    startTransition(() => router.refresh());
  }

  function handleTicketInputChange(raw: string) {
    const upper = raw.toUpperCase();
    if (upper.startsWith("C")) setPrefix("cesta");
    if (upper.startsWith("B")) setPrefix("brinquedo");
    setTicketQuery(upper);
    setJustConfirmedTicketIds([]);
    setFeedback(null);

    const detected = detectarTipoSenha(upper);
    const code = detected.tipo
      ? detected.codigo
      : normalizarNumeroSenha(
          upper,
          upper.startsWith("B")
            ? "brinquedo"
            : upper.startsWith("C")
            ? "cesta"
            : prefix
        );

    if (code) {
      for (const fam of mergedBeneficiarios) {
        const hit = fam.senhas.find(
          (s) => s.numero_senha === code && s.status === "senha_entregue"
        );
        if (hit) {
          setSelectedTicketIds(
            fam.senhas
              .filter((s) => s.status === "senha_entregue")
              .map((s) => s.id)
          );
          return;
        }
      }
    }
    setSelectedTicketIds([]);
  }

  function handlePrefixSwitch(next: "cesta" | "brinquedo") {
    setPrefix(next);
    const digitsOnly = ticketQuery.replace(/^[CB]/i, "");
    setTicketQuery(digitsOnly);
    setJustConfirmedTicketIds([]);
    setFeedback(null);

    const code = normalizarNumeroSenha(digitsOnly, next);
    if (code) {
      for (const fam of mergedBeneficiarios) {
        const hit = fam.senhas.find(
          (s) => s.numero_senha === code && s.status === "senha_entregue"
        );
        if (hit) {
          setSelectedTicketIds(
            fam.senhas
              .filter((s) => s.status === "senha_entregue")
              .map((s) => s.id)
          );
          break;
        }
      }
    } else {
      setSelectedTicketIds([]);
    }
    inputRef.current?.focus();
  }

  function handleOpenTicketInPortaria(ticketCode: string) {
    setMode("senha");
    handleTicketInputChange(ticketCode);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function selectLostFamily(family: BeneficiarioEntrega) {
    setSelectedFamilyId(family.id);
    setSelectedTicketIds(
      family.senhas
        .filter((s) => s.status === "senha_entregue")
        .map((s) => s.id)
    );
    setJustConfirmedTicketIds([]);
    setFeedback(null);
  }

  function toggleTicketSelection(ticketId: string) {
    if (!isAdmin) return;
    setSelectedTicketIds((prev) =>
      prev.includes(ticketId)
        ? prev.filter((id) => id !== ticketId)
        : [...prev, ticketId]
    );
  }

  async function handleConfirmDelivery() {
    if (!isAdmin || !activeFamily || selectedTicketIds.length === 0) return;
    if (mode === "perdida" && !observacao.trim()) {
      setFeedback({
        type: "error",
        message:
          "No modo Senha Perdida, registre uma observação (ex.: conferido RG na portaria).",
      });
      return;
    }

    setSubmitting(true);
    setFeedback(null);
    try {
      const { error } = await supabase.rpc("confirmar_entrega_senhas", {
        p_senha_ids: selectedTicketIds,
        p_senha_perdida: mode === "perdida",
        p_observacao: observacao.trim() || undefined,
      });

      if (error) {
        setFeedback({ type: "error", message: traduzirErroRpc(error.message) });
        await refreshFamilyFromDb(activeFamily.id);
        return;
      }

      const confirmedIds = [...selectedTicketIds];
      const deliveredCodes = activeFamily.senhas
        .filter((s) => confirmedIds.includes(s.id))
        .map((s) => s.numero_senha)
        .join(", ");

      setFeedback({
        type: "success",
        message: `Entrega confirmada para ${activeFamily.nome_responsavel} (${deliveredCodes})!`,
      });
      setJustConfirmedTicketIds(confirmedIds);
      setSelectedTicketIds([]);
      setObservacao("");
      await refreshFamilyFromDb(activeFamily.id);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCancelTicket(e: React.FormEvent) {
    e.preventDefault();
    if (!isAdmin || !cancelingTicket || !activeFamily || !cancelReason.trim()) return;

    setSubmitting(true);
    setFeedback(null);
    try {
      const { error } = await supabase.rpc("cancelar_senha", {
        p_senha_id: cancelingTicket.id,
        p_motivo: cancelReason.trim(),
      });

      if (error) {
        setFeedback({ type: "error", message: traduzirErroRpc(error.message) });
        return;
      }

      setFeedback({
        type: "success",
        message: `Senha ${cancelingTicket.numero_senha} cancelada e devolvida ao estoque.`,
      });
      setCancelingTicket(null);
      setCancelReason("");
      await refreshFamilyFromDb(activeFamily.id);
    } finally {
      setSubmitting(false);
    }
  }

  const pendingTickets = useMemo(
    () =>
      activeFamily?.senhas.filter((s) => s.status === "senha_entregue") ?? [],
    [activeFamily]
  );

  const waitlistActive = useMemo(
    () =>
      activeFamily?.lista_espera.filter((w) => w.status === "aguardando") ?? [],
    [activeFamily]
  );

  const childrenWithSpecialNeeds = useMemo(
    () =>
      activeFamily?.criancas.filter((c) => Boolean(c.necessidade_especial?.trim())) ??
      [],
    [activeFamily]
  );

  const familySteps: StepItem[] = useMemo(() => {
    if (!activeFamily) return [];
    const activeT = activeFamily.senhas.filter((s) => s.status !== "cancelada");
    const deliveredAll =
      activeT.length > 0 && activeT.every((s) => s.status === "entregue");
    const deliveredSome = activeT.some((s) => s.status === "entregue");
    return [
      { label: "Cadastrada", state: "done" },
      { label: "Senha Emitida", state: activeT.length > 0 ? "done" : "pending" },
      {
        label: "Na Portaria",
        state: activeT.length > 0 ? "done" : "pending",
      },
      {
        label: deliveredAll ? "Concluída" : deliveredSome ? "Parcial" : "Entrega",
        state: deliveredAll ? "done" : deliveredSome ? "waitlist" : "pending",
      },
    ];
  }, [activeFamily]);

  const [logFilter, setLogFilter] = useState<"todos" | "entregue" | "cancelada">("todos");

  const recentMovements = useMemo(() => {
    const events: Array<{
      id: string;
      ticket: Tables<"senhas">;
      family: BeneficiarioEntrega;
      childName: string | null;
      actorName: string;
      timestamp: string;
    }> = [];

    for (const family of mergedBeneficiarios) {
      for (const ticket of family.senhas) {
        if (ticket.status !== "entregue" && ticket.status !== "cancelada") continue;
        if (logFilter !== "todos" && ticket.status !== logFilter) continue;

        const timestamp =
          ticket.status === "entregue"
            ? ticket.entregue_em ?? ticket.vinculada_em
            : ticket.cancelada_em ?? ticket.vinculada_em;
        const actorId =
          ticket.status === "entregue" ? ticket.entregue_por : ticket.cancelada_por;
        const child = ticket.crianca_id
          ? family.criancas.find((c) => c.id === ticket.crianca_id)
          : null;

        events.push({
          id: ticket.id,
          ticket,
          family,
          childName: child?.nome ?? null,
          actorName: (actorId && profileNames[actorId]) || "Voluntário",
          timestamp,
        });
      }
    }

    events.sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
    return events.slice(0, 25);
  }, [mergedBeneficiarios, profileNames, logFilter]);

  return (
    <div className="space-y-5">
      <TopbarSlot
        subtitle={
          isAdmin
            ? `${edicaoTitulo} • Conferência anti-duplicidade na portaria`
            : `${edicaoTitulo} • Modo consulta (entrega exclusiva para Administradores)`
        }
        actions={
          <div className="grid grid-cols-2 sm:flex w-full sm:w-auto items-center gap-2">
            <span className="inline-flex min-h-[38px] sm:min-h-0 items-center justify-center gap-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] px-3 py-1.5 text-xs font-bold text-[var(--color-success)] tabular-nums">
              <Package className="h-3.5 w-3.5 shrink-0" />
              <span className="sm:hidden font-semibold">Cestas:</span>
              {metrics.cestasEntregues}/{metrics.cestasVinculadas}
            </span>
            <span className="inline-flex min-h-[38px] sm:min-h-0 items-center justify-center gap-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] px-3 py-1.5 text-xs font-bold text-[var(--color-primary)] tabular-nums">
              <Gift className="h-3.5 w-3.5 shrink-0" />
              <span className="sm:hidden font-semibold">Brinq.:</span>
              {metrics.brinquedosEntregues}/{metrics.brinquedosVinculados}
            </span>
          </div>
        }
      />

      {feedback && (
        <Alert
          variant={feedback.type === "error" ? "error" : "success"}
          title={feedback.type === "error" ? "Atenção" : "Entrega Registrada"}
          onClose={() => setFeedback(null)}
        >
          {feedback.message}
        </Alert>
      )}

      {!isAdmin && (
        <Alert variant="info" title="Modo Somente Consulta">
          Você pode consultar o andamento de senhas e visualizar os logs de movimentações
          recentes abaixo. A confirmação de entregas e cancelamento de senhas são
          exclusivos de Administradores.
        </Alert>
      )}

      <DeliveryProgressBar
        cestasEntregues={metrics.cestasEntregues}
        cestasVinculadas={metrics.cestasVinculadas}
        brinquedosEntregues={metrics.brinquedosEntregues}
        brinquedosVinculados={metrics.brinquedosVinculados}
      />

      {/* Barra Superior de Modo de Conferência (libera 100% da largura) */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-2.5 shadow-[var(--shadow-card)] card-contrast">
          <div
            role="tablist"
            aria-label="Modo de conferência na portaria"
            className="flex flex-wrap gap-2"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === "senha"}
              onClick={() => {
                setMode("senha");
                setJustConfirmedTicketIds([]);
                setFeedback(null);
                setTimeout(() => inputRef.current?.focus(), 50);
              }}
              className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition cursor-pointer ${
                mode === "senha"
                  ? "bg-[var(--color-primary)] text-white shadow-xs"
                  : "bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              <Search className="h-4 w-4 shrink-0" />
              Por Código (C / B)
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={mode === "geral"}
              onClick={() => {
                setMode("geral");
                setJustConfirmedTicketIds([]);
                setFeedback(null);
              }}
              className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition cursor-pointer ${
                mode === "geral"
                  ? "bg-[var(--color-success)] text-white shadow-xs"
                  : "bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              <ClipboardList className="h-4 w-4 shrink-0" />
              <span>Painel de Senhas</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold tabular-nums ${
                  mode === "geral"
                    ? "bg-white/20 text-white"
                    : "bg-[var(--bg-elevated)] text-[var(--text-primary)]"
                }`}
              >
                {metrics.cestasEntregues}/{metrics.cestasVinculadas}
              </span>
            </button>

            {isAdmin && (
              <button
                type="button"
                role="tab"
                aria-selected={mode === "perdida"}
                onClick={() => {
                  setMode("perdida");
                  setJustConfirmedTicketIds([]);
                  setFeedback(null);
                }}
                className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition cursor-pointer ${
                  mode === "perdida"
                    ? "bg-[var(--color-danger)] text-white shadow-xs"
                    : "bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                <KeyRound className="h-4 w-4 shrink-0" />
                Senha Perdida (Admin)
              </button>
            )}
          </div>

          <span className="px-1 sm:px-2 text-[11px] sm:text-xs text-[var(--text-muted)]">
            {mode === "geral"
              ? "Visão geral de senhas C, famílias e crianças"
              : !isAdmin
              ? "Consulta de senha C / B (somente leitura)"
              : mode === "senha"
              ? "Bipar ou digitar código físico C / B"
              : "Busca manual por nome com documento"}
          </span>
        </div>

        {/* Área Principal: Busca, Visão Geral ou Card de Conferência da Família */}
        <div className="space-y-4 min-w-0">
          {mode === "geral" ? (
            <SenhasCestasOverview
              beneficiarios={mergedBeneficiarios}
              profileNames={profileNames}
              isAdmin={isAdmin}
              onOpenInPortaria={handleOpenTicketInPortaria}
            />
          ) : mode === "senha" ? (
            <section className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-5 shadow-[var(--shadow-card)] card-contrast space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                <div className="grid grid-cols-2 gap-2 sm:w-60">
                  <button
                    type="button"
                    onClick={() => handlePrefixSwitch("cesta")}
                    className={`min-h-[52px] rounded-xl border px-3 py-2 text-sm font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
                      prefix === "cesta"
                        ? "border-[var(--color-success)] bg-[var(--color-success)] text-white shadow-sm"
                        : "border-[var(--border-default)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]"
                    }`}
                  >
                    <Package className="h-4 w-4" />
                    Cesta [C]
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePrefixSwitch("brinquedo")}
                    className={`min-h-[52px] rounded-xl border px-3 py-2 text-sm font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
                      prefix === "brinquedo"
                        ? "border-[var(--color-primary)] bg-[var(--color-primary)] text-white shadow-sm"
                        : "border-[var(--border-default)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]"
                    }`}
                  >
                    <Gift className="h-4 w-4" />
                    Brinq. [B]
                  </button>
                </div>

                <div className="flex-1">
                  <FieldLabel htmlFor="ticket-search-input">
                    Código da senha física
                  </FieldLabel>
                  <div className="relative">
                    <input
                      id="ticket-search-input"
                      ref={inputRef}
                      type="text"
                      autoFocus
                      value={ticketQuery}
                      onChange={(e) => handleTicketInputChange(e.target.value)}
                      placeholder={prefix === "cesta" ? "Ex.: 10 ou C10" : "Ex.: 10 ou B10"}
                      className="min-h-[52px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-secondary)] px-4 pr-24 font-mono-data text-xl font-bold tracking-wider text-[var(--text-primary)] placeholder:text-sm placeholder:font-sans placeholder:tracking-normal focus:border-[var(--color-primary)] focus:bg-[var(--bg-elevated)] focus:outline-none"
                    />
                    {ticketQuery && (
                      <button
                        type="button"
                        onClick={() => {
                          setTicketQuery("");
                          setSelectedTicketIds([]);
                          setJustConfirmedTicketIds([]);
                          setFeedback(null);
                          inputRef.current?.focus();
                        }}
                        className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[38px] rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] cursor-pointer"
                      >
                        Limpar
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {resolvedTicketCode && !ticketMatch && (
                <p className="rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-default)] p-3 text-xs text-[var(--text-secondary)]">
                  Nenhuma família vinculada à senha{" "}
                  <strong className="text-[var(--text-primary)] font-mono-data">
                    {resolvedTicketCode}
                  </strong>{" "}
                  nesta edição.
                </p>
              )}
            </section>
          ) : (
            <section className="rounded-2xl border border-[var(--color-danger)]/40 bg-[var(--bg-elevated)] p-5 shadow-[var(--shadow-card)] card-contrast space-y-4">
              <Alert variant="error" title="Modo Exclusivo Admin — Senha Perdida">
                Utilize quando o responsável perder o papel impresso. Confira um documento na
                portaria antes de confirmar a retirada.
              </Alert>

              <div>
                <FieldLabel htmlFor="lost-ticket-search">
                  Nome do responsável ou cônjuge (mín. 2 letras)
                </FieldLabel>
                <div className="relative">
                  <Search
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
                  />
                  <input
                    id="lost-ticket-search"
                    type="text"
                    value={nameQuery}
                    onChange={(e) => {
                      setNameQuery(e.target.value);
                      setSelectedFamilyId(null);
                      setSelectedTicketIds([]);
                    }}
                    placeholder="Digite o nome..."
                    className={`${swissInputClass} pl-10`}
                  />
                </div>
              </div>

              {nameQuery.trim().length >= 2 && (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {nameMatches.length === 0 ? (
                    <p className="text-xs text-[var(--text-secondary)]">
                      Nenhuma família com senhas ativas encontrada.
                    </p>
                  ) : (
                    nameMatches.map((fam) => {
                      const pendentes = fam.senhas.filter(
                        (s) => s.status === "senha_entregue"
                      ).length;
                      const isSel = selectedFamilyId === fam.id;
                      return (
                        <button
                          key={fam.id}
                          type="button"
                          onClick={() => selectLostFamily(fam)}
                          className={`flex items-center justify-between rounded-xl border p-3 text-left transition cursor-pointer ${
                            isSel
                              ? "border-[var(--color-primary)] bg-[var(--color-primary-soft)]"
                              : "border-[var(--border-default)] bg-[var(--bg-secondary)] hover:bg-[var(--bg-elevated)]"
                          }`}
                        >
                          <div className="min-w-0 pr-2">
                            <p className="text-sm font-bold text-[var(--text-primary)] truncate">
                              {fam.nome_responsavel}
                            </p>
                            <p className="text-xs text-[var(--text-secondary)] truncate">
                              {fam.regiao ?? "Sem região"}
                            </p>
                          </div>
                          <Badge tone={pendentes > 0 ? "warning" : "success"}>
                            {pendentes > 0 ? `${pendentes} pend.` : "Entregue"}
                          </Badge>
                        </button>
                      );
                    })
                  )}
                </div>
              )}
            </section>
          )}

          {/* Card Unificado da Família */}
          {activeFamily && (
            <section className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-5 sm:p-6 space-y-5 shadow-[var(--shadow-card)] card-contrast">
              {activeMatchedTicket?.status === "entregue" &&
                !justConfirmedTicketIds.includes(activeMatchedTicket.id) && (
                <div
                  role="alert"
                  className="flex items-start gap-3 rounded-xl bg-[var(--color-danger)] p-4 text-white shadow-sm"
                >
                  <AlertOctagon className="mt-0.5 h-6 w-6 shrink-0" />
                  <div className="space-y-1">
                    <p className="font-bold text-base">
                      ALERTA: Senha {activeMatchedTicket.numero_senha} JÁ FOI ENTREGUE!
                    </p>
                    <p className="text-sm text-white/95">
                      Entregue por{" "}
                      <strong>
                        {(activeMatchedTicket.entregue_por &&
                          profileNames[activeMatchedTicket.entregue_por]) ||
                          "voluntário"}
                      </strong>{" "}
                      em <strong>{formatDateTimeBR(activeMatchedTicket.entregue_em)}</strong>
                      {activeMatchedTicket.senha_perdida ? " (via Senha Perdida)." : "."}
                    </p>
                  </div>
                </div>
              )}

              {activeMatchedTicket?.status === "cancelada" && (
                <Alert variant="warning" title={`Senha ${activeMatchedTicket.numero_senha} cancelada`}>
                  Cancelada em {formatDateTimeBR(activeMatchedTicket.cancelada_em)}.
                  {activeMatchedTicket.motivo_cancelamento
                    ? ` Motivo: ${activeMatchedTicket.motivo_cancelamento}`
                    : ""}
                </Alert>
              )}

              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <UserCheck className="h-5 w-5 text-[var(--color-success)]" />
                    <h2 className="font-display text-xl font-extrabold text-[var(--text-primary)]">
                      {activeFamily.nome_responsavel}
                    </h2>
                    {activeFamily.regiao && (
                      <Badge tone="neutral">{activeFamily.regiao}</Badge>
                    )}
                  </div>
                  {activeFamily.nome_conjuge && (
                    <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                      Cônjuge:{" "}
                      <strong className="text-[var(--text-primary)]">
                        {activeFamily.nome_conjuge}
                      </strong>
                    </p>
                  )}
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5 tabular-nums">
                    {formatarTelefoneBR(activeFamily.contato)}
                    {activeFamily.endereco ? ` • ${activeFamily.endereco}` : ""}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {justConfirmedTicketIds.length > 0 && (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setTicketQuery("");
                        setNameQuery("");
                        setSelectedFamilyId(null);
                        setSelectedTicketIds([]);
                        setJustConfirmedTicketIds([]);
                        setFeedback(null);
                        setTimeout(() => inputRef.current?.focus(), 40);
                      }}
                    >
                      Próximo atendimento
                    </Button>
                  )}

                  {isAdmin && pendingTickets.length > 0 && (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() =>
                        setSelectedTicketIds(
                          selectedTicketIds.length === pendingTickets.length
                            ? []
                            : pendingTickets.map((t) => t.id)
                        )
                      }
                    >
                      {selectedTicketIds.length === pendingTickets.length
                        ? "Desmarcar todas"
                        : `Marcar pendentes (${pendingTickets.length})`}
                    </Button>
                  )}
                </div>
              </div>

              <ProgressStepper steps={familySteps} />

              {childrenWithSpecialNeeds.length > 0 && (
                <Alert variant="warning" title="Atenção — Necessidade Especial">
                  <ul className="space-y-0.5 text-xs">
                    {childrenWithSpecialNeeds.map((c) => (
                      <li key={c.id}>
                        <strong>{c.nome}:</strong> {c.necessidade_especial}
                      </li>
                    ))}
                  </ul>
                </Alert>
              )}

              {waitlistActive.length > 0 && (
                <Alert variant="info" title="Família na Lista de Espera Ativa">
                  <ul className="space-y-0.5 text-xs">
                    {waitlistActive.map((w) => {
                      const child = activeFamily.criancas.find(
                        (c) => c.id === w.crianca_id
                      );
                      return (
                        <li key={w.id}>
                          {w.tipo === "brinquedo"
                            ? `Aguardando BRINQUEDO para ${child?.nome ?? "criança"} (${
                                w.faixa_etaria_esperada ?? "faixa n/i"
                              })${
                                w.prioridade === false
                                  ? " — Sem prioridade (aguarda sobra)."
                                  : " — família retirou cesta e aguarda brinquedo."
                              }`
                            : `Aguardando CESTA BÁSICA${
                                w.prioridade === false
                                  ? " — Sem prioridade (aguarda sobra)."
                                  : "."
                              }`}
                        </li>
                      );
                    })}
                  </ul>
                </Alert>
              )}

              <div className="space-y-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Senhas desta família ({activeFamily.senhas.length})
                </h3>

                {activeFamily.senhas.map((ticket) => {
                  const isPending = ticket.status === "senha_entregue";
                  const isDelivered = ticket.status === "entregue";
                  const isChecked = selectedTicketIds.includes(ticket.id);
                  const child = activeFamily.criancas.find(
                    (c) => c.id === ticket.crianca_id
                  );
                  const isHighlighted = activeMatchedTicket?.id === ticket.id;

                  const caixaInfo =
                    ticket.tipo === "brinquedo" &&
                    ticket.faixa_etaria_estoque &&
                    ticket.genero_estoque
                      ? `Caixa: ${ticket.faixa_etaria_estoque} anos • ${
                          GENERO_LABELS[ticket.genero_estoque as GeneroEstoque] ??
                          ticket.genero_estoque
                        }`
                      : null;

                  const entregueMeta = isDelivered
                    ? `Entregue por ${
                        (ticket.entregue_por && profileNames[ticket.entregue_por]) ||
                        "voluntário"
                      } em ${formatDateTimeBR(ticket.entregue_em)}`
                    : ticket.status === "cancelada" && ticket.motivo_cancelamento
                    ? `Cancelada: ${ticket.motivo_cancelamento}`
                    : null;

                  return (
                    <div
                      key={ticket.id}
                      className="flex flex-col gap-2 sm:flex-row sm:items-center"
                    >
                      <div className="flex flex-1 items-center gap-2.5">
                        {isAdmin && (
                          <button
                            type="button"
                            disabled={!isPending}
                            onClick={() => isPending && toggleTicketSelection(ticket.id)}
                            aria-label={
                              isPending
                                ? `Selecionar senha ${ticket.numero_senha}`
                                : `Senha ${ticket.numero_senha}`
                            }
                            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                              isPending
                                ? isChecked
                                  ? "border-[var(--color-success)] bg-[var(--color-success)] text-white cursor-pointer"
                                  : "border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] cursor-pointer hover:bg-[var(--bg-secondary)]"
                                : isDelivered
                                ? "border-[var(--color-success)]/30 bg-[var(--color-success-soft)] text-[var(--color-success)] cursor-default"
                                : "border-[var(--border-default)] bg-[var(--bg-secondary)] text-[var(--color-danger)] cursor-default"
                            }`}
                          >
                            {isPending ? (
                              isChecked ? (
                                <CheckSquare className="h-5 w-5" />
                              ) : (
                                <Square className="h-5 w-5" />
                              )
                            ) : isDelivered ? (
                              <CheckCircle2 className="h-5 w-5" />
                            ) : (
                              <XCircle className="h-5 w-5" />
                            )}
                          </button>
                        )}

                        <div className="flex-1 min-w-0">
                          <TicketStub
                            tipo={ticket.tipo as "cesta" | "brinquedo"}
                            numero={ticket.numero_senha}
                            status={
                              ticket.status as "senha_entregue" | "entregue" | "cancelada"
                            }
                            subtitle={
                              ticket.tipo === "cesta"
                                ? "Cesta Básica"
                                : `Brinquedo • ${child?.nome ?? "Criança"}`
                            }
                            meta={caixaInfo ?? entregueMeta}
                            highlight={isHighlighted || (isAdmin && isChecked)}
                            onClick={
                              isAdmin && isPending
                                ? () => toggleTicketSelection(ticket.id)
                                : undefined
                            }
                          />
                        </div>
                      </div>

                      {isAdmin && isPending && (
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => {
                            setCancelingTicket(ticket);
                            setCancelReason("");
                          }}
                          className="self-end sm:self-center shrink-0"
                        >
                          Cancelar
                        </Button>
                      )}
                    </div>
                  );
                })}
              </div>

              {isAdmin && pendingTickets.length > 0 && (
                <div className="sticky bottom-3 z-20 space-y-3 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elevated)]/95 p-4 shadow-lg backdrop-blur-sm card-contrast">
                  <div>
                    <FieldLabel htmlFor="delivery-obs">
                      {mode === "perdida"
                        ? "Observação obrigatória (documento conferido na portaria)"
                        : "Observação da entrega (opcional)"}
                    </FieldLabel>
                    <input
                      id="delivery-obs"
                      type="text"
                      value={observacao}
                      onChange={(e) => setObservacao(e.target.value)}
                      placeholder={
                        mode === "perdida"
                          ? "Ex.: RG conferido com cônjuge na portaria"
                          : "Ex.: Retirado por vizinho autorizado"
                      }
                      className={swissInputClass}
                    />
                  </div>

                  <Button
                    variant={mode === "perdida" ? "primary" : "pine"}
                    size="lg"
                    disabled={submitting || selectedTicketIds.length === 0}
                    onClick={handleConfirmDelivery}
                    className="w-full"
                  >
                    {submitting
                      ? "Registrando entrega..."
                      : mode === "perdida"
                      ? `Confirmar via Senha Perdida (${selectedTicketIds.length})`
                      : `Confirmar Entrega (${selectedTicketIds.length})`}
                  </Button>
                </div>
              )}
            </section>
          )}
        </div>
      </div>

      {/* Histórico / Logs de Movimentações Recentes */}
      {mode !== "geral" && (
        <section
          aria-label="Movimentações recentes de entregas"
          className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-5 shadow-[var(--shadow-card)] card-contrast space-y-4"
        >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-default)] pb-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--color-primary-soft)] text-[var(--color-primary)]">
              <History className="h-4 w-4" />
            </span>
            <div>
              <h2 className="font-display text-base font-extrabold text-[var(--text-primary)]">
                Movimentações Recentes
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Registro cronológico das últimas senhas entregues ou canceladas
              </p>
            </div>
          </div>

          <div
            role="tablist"
            aria-label="Filtrar tipo de movimentação"
            className="grid grid-cols-3 sm:inline-flex w-full sm:w-auto rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] p-1 text-xs font-bold"
          >
            {(
              [
                { id: "todos", label: "Todas" },
                { id: "entregue", label: "Entregues" },
                { id: "cancelada", label: "Canceladas" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                role="tab"
                aria-selected={logFilter === opt.id}
                onClick={() => setLogFilter(opt.id)}
                className={`min-h-[40px] sm:min-h-0 rounded-xl px-2.5 sm:px-3 py-1.5 sm:py-1 text-center transition cursor-pointer ${
                  logFilter === opt.id
                    ? "bg-[var(--bg-elevated)] text-[var(--color-primary)] shadow-2xs"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {recentMovements.length === 0 ? (
          <p className="py-4 text-center text-xs text-[var(--text-secondary)]">
            Nenhuma movimentação registrada ainda nesta edição.
          </p>
        ) : (
          <ul className="divide-y divide-[var(--border-default)]">
            {recentMovements.map((ev) => {
              const isDelivered = ev.ticket.status === "entregue";
              return (
                <li
                  key={ev.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    <Badge
                      tone={
                        isDelivered
                          ? ev.ticket.tipo === "cesta"
                            ? "pine"
                            : "crimson"
                          : "danger"
                      }
                    >
                      {ev.ticket.numero_senha}
                    </Badge>
                    <Badge tone={isDelivered ? "success" : "danger"}>
                      {isDelivered ? "Entregue" : "Cancelada"}
                    </Badge>
                    <span className="font-bold text-sm text-[var(--text-primary)] sm:truncate leading-snug">
                      {ev.family.nome_responsavel}
                    </span>
                    {ev.childName && (
                      <span className="text-[var(--text-secondary)]">
                        • Criança: {ev.childName}
                      </span>
                    )}
                    {ev.ticket.senha_perdida && (
                      <Badge tone="warning">Senha Perdida</Badge>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-[var(--text-secondary)] shrink-0 tabular-nums">
                    {(ev.ticket.observacao_entrega || ev.ticket.motivo_cancelamento) && (
                      <span className="rounded-xl bg-[var(--bg-secondary)] px-2.5 py-0.5 text-[11px] text-[var(--text-primary)] sm:max-w-xs sm:truncate leading-relaxed">
                        {isDelivered
                          ? ev.ticket.observacao_entrega
                          : ev.ticket.motivo_cancelamento}
                      </span>
                    )}
                    <span>
                      Por <strong className="text-[var(--text-primary)]">{ev.actorName}</strong>{" "}
                      • {formatDateTimeBR(ev.timestamp)}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        </section>
      )}

      {/* Modal Cancelamento Admin */}
      <Modal
        open={Boolean(cancelingTicket)}
        onOpenChange={(open) => {
          if (!open) setCancelingTicket(null);
        }}
        title={
          cancelingTicket
            ? `Cancelar Senha ${cancelingTicket.numero_senha}`
            : "Cancelar Senha"
        }
        description="O item será devolvido imediatamente para o saldo disponível no estoque."
        accent="crimson"
      >
        <form onSubmit={handleCancelTicket} className="space-y-4">
          <div>
            <FieldLabel htmlFor="cancel-ticket-reason">
              Motivo do cancelamento
            </FieldLabel>
            <textarea
              id="cancel-ticket-reason"
              required
              rows={3}
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Ex.: Família desistiu / correção de vínculo"
              className={swissTextareaClass}
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setCancelingTicket(null)}>
              Voltar
            </Button>
            <Button
              type="submit"
              variant="primary"
              disabled={submitting || !cancelReason.trim()}
            >
              {submitting ? "Cancelando..." : "Confirmar Cancelamento"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
