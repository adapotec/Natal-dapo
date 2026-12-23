"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Clock,
  Gift,
  MessageCircle,
  Package,
  Search,
  Ticket,
  XCircle,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  FAIXAS_ETARIAS,
  GENEROS_CRIANCA,
  GENEROS_ESTOQUE,
  GENERO_LABELS,
  type FaixaEtaria,
  type GeneroEstoque,
  type SaldoEstoqueResponse,
} from "@/lib/domain/constants";
import {
  buildWhatsAppUrl,
  calcularFaixaEtaria,
  correspondeBuscaTexto,
  formatarTelefoneBR,
  getToySaldoDisponivel,
  normalizarNumeroSenha,
  traduzirErroRpc,
} from "@/lib/domain/normalizers";
import type { Tables } from "@/types/database.types";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import {
  FieldLabel,
  swissInputClass,
  swissSelectClass,
} from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { TopbarSlot } from "@/components/layout/HeaderSlotContext";

export type WaitlistEntry = Tables<"lista_espera"> & {
  beneficiarios:
    | (Tables<"beneficiarios"> & {
        senhas: Pick<Tables<"senhas">, "id" | "tipo" | "numero_senha" | "status">[];
      })
    | null;
  criancas: Tables<"criancas"> | null;
};

interface EsperaClientProps {
  edicaoId: string;
  isAdmin: boolean;
  items: WaitlistEntry[];
  saldo: SaldoEstoqueResponse | null;
}

function getStockDisponivelForChild(
  saldo: SaldoEstoqueResponse | null,
  faixa: string | null,
  genero: string | null
): { especifico: number; unissex: number; total: number } {
  if (!saldo || !faixa || !genero) {
    return { especifico: 0, unissex: 0, total: 0 };
  }
  const esp =
    saldo.brinquedos_matriz.find(
      (m) => m.faixa_etaria === faixa && m.genero === genero
    )?.disponivel ?? 0;
  const uni =
    saldo.brinquedos_matriz.find(
      (m) => m.faixa_etaria === faixa && m.genero === "unissex"
    )?.disponivel ?? 0;
  return { especifico: esp, unissex: uni, total: esp + uni };
}

export function EsperaClient({
  edicaoId,
  isAdmin,
  items,
  saldo,
}: EsperaClientProps) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [, startTransition] = useTransition();

  const [freshItems, setFreshItems] = useState<Record<string, WaitlistEntry>>({});
  const [freshSaldo, setFreshSaldo] = useState<SaldoEstoqueResponse | null>(
    null
  );
  const saldoAtual = freshSaldo ?? saldo;

  const [queueTab, setQueueTab] = useState<"brinquedo" | "cesta">("brinquedo");
  const [statusFilter, setStatusFilter] = useState<
    "aguardando" | "convertida" | "cancelada"
  >("aguardando");
  const [faixaFilter, setFaixaFilter] = useState<string>("todas");
  const [generoFilter, setGeneroFilter] = useState<string>("todos");
  const [onlyWithStock, setOnlyWithStock] = useState(false);
  const [search, setSearch] = useState("");

  const [convertingItem, setConvertingItem] = useState<WaitlistEntry | null>(null);
  const [cancelingItem, setCancelingItem] = useState<WaitlistEntry | null>(null);
  const [ticketInput, setTicketInput] = useState("");
  const [convertFaixa, setConvertFaixa] = useState<FaixaEtaria>("0-5");
  const [convertGenero, setConvertGenero] = useState<GeneroEstoque>("unissex");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "error" | "success";
    message: string;
  } | null>(null);

  const orderedItems = useMemo(() => {
    const merged =
      Object.keys(freshItems).length === 0
        ? items
        : items.map((item) => freshItems[item.id] ?? item);
    return [...merged].sort((a, b) => {
      const pa = a.prioridade === false ? 0 : 1;
      const pb = b.prioridade === false ? 0 : 1;
      if (pa !== pb) return pb - pa;
      return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
    });
  }, [items, freshItems]);

  const counts = useMemo(() => {
    const waitingCesta = orderedItems.filter(
      (i) => i.tipo === "cesta" && i.status === "aguardando"
    ).length;
    const waitingBrinquedo = orderedItems.filter(
      (i) => i.tipo === "brinquedo" && i.status === "aguardando"
    ).length;
    const waitingPriority = orderedItems.filter(
      (i) =>
        i.tipo === queueTab &&
        i.status === "aguardando" &&
        i.prioridade !== false
    ).length;
    const waitingSurplus = orderedItems.filter(
      (i) =>
        i.tipo === queueTab &&
        i.status === "aguardando" &&
        i.prioridade === false
    ).length;
    return { waitingCesta, waitingBrinquedo, waitingPriority, waitingSurplus };
  }, [orderedItems, queueTab]);

  const fifoPositionMap = useMemo(() => {
    const map = new Map<string, number>();
    let cIdx = 1;
    let bIdx = 1;
    for (const item of orderedItems) {
      if (item.status !== "aguardando") continue;
      if (item.tipo === "cesta") {
        map.set(item.id, cIdx++);
      } else if (item.tipo === "brinquedo") {
        map.set(item.id, bIdx++);
      }
    }
    return map;
  }, [orderedItems]);

  const filteredItems = useMemo(() => {
    const q = search.trim();
    return orderedItems.filter((item) => {
      if (item.tipo !== queueTab) return false;
      if (item.status !== statusFilter) return false;

      if (queueTab === "brinquedo") {
        const faixa =
          item.criancas?.faixa_etaria ??
          calcularFaixaEtaria(item.criancas?.idade) ??
          item.faixa_etaria_esperada;
        const genero = childOrItemGender(item);
        if (faixaFilter !== "todas" && faixa !== faixaFilter) return false;
        if (generoFilter !== "todos" && genero !== generoFilter) return false;
        if (
          onlyWithStock &&
          getStockDisponivelForChild(saldoAtual, faixa, genero).total <= 0
        ) {
          return false;
        }
      } else if (onlyWithStock && (saldoAtual?.cestas.disponivel ?? 0) <= 0) {
        return false;
      }

      if (q) {
        const score = correspondeBuscaTexto(
          q,
          [
            item.beneficiarios?.nome_responsavel,
            item.beneficiarios?.nome_conjuge,
            item.criancas?.nome,
            item.beneficiarios?.regiao,
          ],
          [item.beneficiarios?.contato, item.beneficiarios?.contato_secundario]
        );
        if (score === 0) {
          return false;
        }
      }

      return true;
    });
  }, [orderedItems, queueTab, statusFilter, faixaFilter, generoFilter, onlyWithStock, saldoAtual, search]);

  function childOrItemGender(item: WaitlistEntry) {
    return item.criancas?.genero ?? item.genero_esperado;
  }

  function openConvertModal(item: WaitlistEntry) {
    setConvertingItem(item);
    setTicketInput(item.tipo === "cesta" ? "C" : "B");
    setFeedback(null);
    if (item.tipo === "brinquedo") {
      const defaultFaixa =
        (item.criancas?.faixa_etaria as FaixaEtaria | null) ??
        calcularFaixaEtaria(item.criancas?.idade) ??
        (item.faixa_etaria_esperada as FaixaEtaria | null) ??
        "0-5";
      const defaultGenero =
        (item.criancas?.genero as GeneroEstoque | null) ??
        (item.genero_esperado as GeneroEstoque | null) ??
        "unissex";
      setConvertFaixa(defaultFaixa);
      setConvertGenero(defaultGenero);
    }
  }

  async function handleConvertTicket(e: React.FormEvent) {
    e.preventDefault();
    if (!isAdmin || !convertingItem) return;
    setFeedback(null);

    const tipo = convertingItem.tipo as "cesta" | "brinquedo";
    const normalized = normalizarNumeroSenha(ticketInput, tipo);
    if (!normalized) {
      setFeedback({
        type: "error",
        message:
          tipo === "cesta"
            ? "Informe um número válido de cesta (ex.: C10 ou 10)."
            : "Informe um número válido de brinquedo (ex.: B10 ou 10).",
      });
      return;
    }

    setSubmitting(true);
    try {
      if (tipo === "cesta") {
        const { error } = await supabase.rpc("vincular_senha_cesta", {
          p_edicao_id: edicaoId,
          p_beneficiario_id: convertingItem.beneficiario_id,
          p_numero_senha: normalized,
        });
        if (error) {
          setFeedback({ type: "error", message: traduzirErroRpc(error.message) });
          return;
        }
      } else {
        if (!convertingItem.crianca_id) {
          setFeedback({
            type: "error",
            message: "Registro de espera sem criança associada.",
          });
          return;
        }
        const { error } = await supabase.rpc("vincular_senha_brinquedo", {
          p_edicao_id: edicaoId,
          p_beneficiario_id: convertingItem.beneficiario_id,
          p_crianca_id: convertingItem.crianca_id,
          p_numero_senha: normalized,
          p_faixa_etaria_estoque: convertFaixa,
          p_genero_estoque: convertGenero,
        });
        if (error) {
          setFeedback({ type: "error", message: traduzirErroRpc(error.message) });
          return;
        }
      }

      const { data: nextSaldo } = await supabase.rpc("get_saldo_estoque", {
        p_edicao_id: edicaoId,
      });
      if (nextSaldo) {
        setFreshSaldo(nextSaldo as unknown as SaldoEstoqueResponse);
      }
      const targetId = convertingItem.id;
      setFreshItems((prev) => ({
        ...prev,
        [targetId]: {
          ...convertingItem,
          status: "convertida",
          convertida_em: new Date().toISOString(),
        },
      }));
      setFeedback({
        type: "success",
        message: `Senha ${normalized} vinculada e removida da lista de espera!`,
      });
      setConvertingItem(null);
      setTicketInput("");
      startTransition(() => router.refresh());
    } finally {
      setSubmitting(false);
    }
  }

  async function confirmCancelWaitlist() {
    if (!isAdmin || !cancelingItem) return;

    setSubmitting(true);
    setFeedback(null);
    try {
      const { error } = await supabase
        .from("lista_espera")
        .update({ status: "cancelada" })
        .eq("id", cancelingItem.id);

      if (error) {
        setFeedback({ type: "error", message: traduzirErroRpc(error.message) });
        return;
      }

      const targetId = cancelingItem.id;
      setFreshItems((prev) => ({
        ...prev,
        [targetId]: { ...cancelingItem, status: "cancelada" },
      }));
      setFeedback({ type: "success", message: "Item cancelado na lista de espera." });
      setCancelingItem(null);
      startTransition(() => router.refresh());
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-5">
      <TopbarSlot
        subtitle="Filas cronológicas FIFO com indicação de espera parcial"
        actions={
          <div className="flex items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] px-2.5 py-1.5 text-xs font-bold text-[var(--color-success)] tabular-nums">
              <Package className="h-3.5 w-3.5" />
              {saldoAtual?.cestas.disponivel ?? 0}
            </span>
            <span className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] px-2.5 py-1.5 text-xs font-bold text-[var(--color-primary)] tabular-nums">
              <Gift className="h-3.5 w-3.5" />
              {saldoAtual?.brinquedos_total.disponivel ?? 0}
            </span>
          </div>
        }
      />

      {feedback && (
        <Alert
          variant={feedback.type === "error" ? "error" : "success"}
          onClose={() => setFeedback(null)}
        >
          {feedback.message}
        </Alert>
      )}

      {/* Abas de Fila (.tab-btn ELO) & Filtro de Status */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="grid grid-cols-2 sm:flex w-full sm:w-auto gap-2">
          <button
            type="button"
            onClick={() => setQueueTab("brinquedo")}
            className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-3 sm:px-4 py-2 text-xs sm:text-sm transition cursor-pointer ${
              queueTab === "brinquedo" ? "tab-btn-active" : "tab-btn-unselected"
            }`}
          >
            <Gift className="h-4 w-4 shrink-0" />
            <span>Fila Brinquedos ({counts.waitingBrinquedo})</span>
          </button>
          <button
            type="button"
            onClick={() => setQueueTab("cesta")}
            className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-3 sm:px-4 py-2 text-xs sm:text-sm transition cursor-pointer ${
              queueTab === "cesta" ? "tab-btn-active" : "tab-btn-unselected"
            }`}
          >
            <Package className="h-4 w-4 shrink-0" />
            <span>Fila Cestas ({counts.waitingCesta})</span>
          </button>
        </div>

        <div className="grid grid-cols-3 sm:inline-flex w-full sm:w-auto rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-1 shadow-[var(--shadow-card)] card-contrast text-xs font-semibold">
          {(["aguardando", "convertida", "cancelada"] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`min-h-[40px] sm:min-h-0 rounded-xl px-2.5 sm:px-3 py-1.5 text-center capitalize transition cursor-pointer ${
                statusFilter === st
                  ? "bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-bold"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              {st === "aguardando"
                ? "Aguardando"
                : st === "convertida"
                ? "Convertidas"
                : "Canceladas"}
            </button>
          ))}
        </div>
      </div>

      {/* Filtros acessíveis */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-4 sm:grid-cols-4 shadow-[var(--shadow-card)] card-contrast">
        <div className="sm:col-span-2">
          <FieldLabel htmlFor="espera-busca">Buscar na fila</FieldLabel>
          <div className="relative">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
            />
            <input
              id="espera-busca"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Responsável, criança ou região..."
              className={`${swissInputClass} pl-9`}
            />
          </div>
        </div>

        {queueTab === "brinquedo" && (
          <>
            <div>
              <FieldLabel htmlFor="espera-faixa">Faixa etária</FieldLabel>
              <select
                id="espera-faixa"
                value={faixaFilter}
                onChange={(e) => setFaixaFilter(e.target.value)}
                className={swissSelectClass}
              >
                <option value="todas">Todas as faixas</option>
                {FAIXAS_ETARIAS.map((f) => (
                  <option key={f} value={f}>
                    {f} anos
                  </option>
                ))}
              </select>
            </div>

            <div>
              <FieldLabel htmlFor="espera-genero">Gênero</FieldLabel>
              <select
                id="espera-genero"
                value={generoFilter}
                onChange={(e) => setGeneroFilter(e.target.value)}
                className={swissSelectClass}
              >
                <option value="todos">Todos os gêneros</option>
                {GENEROS_CRIANCA.map((g) => (
                  <option key={g} value={g}>
                    {GENERO_LABELS[g]}
                  </option>
                ))}
              </select>
            </div>
          </>
        )}

        <div className={queueTab === "brinquedo" ? "sm:col-span-4 flex items-center" : "sm:col-span-2 flex items-end"}>
          <label
            htmlFor="espera-com-estoque"
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] cursor-pointer select-none"
          >
            <input
              id="espera-com-estoque"
              type="checkbox"
              checked={onlyWithStock}
              onChange={(e) => setOnlyWithStock(e.target.checked)}
              className="h-4 w-4 accent-[var(--color-success)]"
            />
            Somente com estoque disponível agora
          </label>
        </div>
      </div>

      {/* Lista FIFO com Stepper */}
      {statusFilter === "aguardando" &&
        (counts.waitingPriority > 0 || counts.waitingSurplus > 0) && (
          <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
            <span className="font-semibold text-[var(--text-primary)]">
              Ordem da fila ({queueTab === "cesta" ? "Cestas" : "Brinquedos"}):
            </span>
            <Badge tone="crimson">{counts.waitingPriority} prioritária(s)</Badge>
            <Badge tone="warning">
              {counts.waitingSurplus} sem prioridade (sobra)
            </Badge>
          </div>
        )}

      {filteredItems.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)] p-8 text-center text-sm text-[var(--text-secondary)] card-contrast">
          Nenhum registro encontrado nesta fila com os filtros atuais.
        </div>
      ) : (
        <div className="space-y-3">
          {filteredItems.map((item) => {
            const fifoPos = fifoPositionMap.get(item.id);
            const ben = item.beneficiarios;
            const child = item.criancas;

            const activeCesta = ben?.senhas?.find(
              (s) => s.tipo === "cesta" && s.status !== "cancelada"
            );

            const faixa =
              child?.faixa_etaria ??
              calcularFaixaEtaria(child?.idade) ??
              item.faixa_etaria_esperada;
            const genero = child?.genero ?? item.genero_esperado;
            const stockMatch =
              item.tipo === "brinquedo"
                ? getStockDisponivelForChild(saldoAtual, faixa, genero)
                : {
                    especifico: saldoAtual?.cestas.disponivel ?? 0,
                    unissex: 0,
                    total: saldoAtual?.cestas.disponivel ?? 0,
                  };

            const validDigits = ben?.contato?.replace(/\D/g, "") ?? "";
            const canWhats = validDigits.length === 10 || validDigits.length === 11;

            return (
              <article
                key={item.id}
                className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-4 sm:p-5 shadow-[var(--shadow-card)] card-contrast space-y-3"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      {fifoPos && (
                        <Badge tone={item.prioridade === false ? "neutral" : "crimson"}>
                          #{fifoPos} FIFO
                        </Badge>
                      )}
                      {item.prioridade === false && (
                        <Badge tone="warning">Sem prioridade • Sobra</Badge>
                      )}
                      <h2 className="font-bold text-base text-[var(--text-primary)]">
                        {ben?.nome_responsavel ?? "Família não identificada"}
                      </h2>
                      {ben?.regiao && <Badge tone="neutral">{ben.regiao}</Badge>}
                      {item.tipo === "brinquedo" && activeCesta && (
                        <Badge tone="info">
                          Possui Cesta {activeCesta.numero_senha} • Espera Parcial
                        </Badge>
                      )}
                      {item.status === "aguardando" &&
                        stockMatch.total > 0 &&
                        (item.prioridade === false ? (
                          <Badge tone="neutral">
                            Saldo atual: {stockMatch.total} (aguarda sobra)
                          </Badge>
                        ) : (
                          <Badge tone="success">
                            Estoque disponível ({stockMatch.total})
                          </Badge>
                        ))}
                    </div>

                    {ben?.nome_conjuge && (
                      <p className="text-xs text-[var(--text-secondary)]">
                        Cônjuge:{" "}
                        <strong className="text-[var(--text-primary)]">
                          {ben.nome_conjuge}
                        </strong>
                      </p>
                    )}

                    {item.tipo === "brinquedo" && (
                      <div className="flex flex-wrap items-center gap-2 text-sm text-[var(--text-primary)]">
                        <Gift className="h-4 w-4 text-[var(--color-primary)]" />
                        <span className="font-semibold">
                          Criança: {child?.nome ?? "Não informada"}
                        </span>
                        {child?.idade !== null && child?.idade !== undefined && (
                          <span className="text-xs text-[var(--text-secondary)]">
                            ({child.idade} anos)
                          </span>
                        )}
                        {faixa ? (
                          <Badge tone="neutral">{faixa} anos</Badge>
                        ) : (
                          <Badge tone="warning">Faixa pendente</Badge>
                        )}
                        {genero ? (
                          <Badge tone="neutral">
                            {GENERO_LABELS[genero as keyof typeof GENERO_LABELS] ?? genero}
                          </Badge>
                        ) : (
                          <Badge tone="warning">Gênero pendente</Badge>
                        )}
                        {child?.necessidade_especial && (
                          <Badge tone="crimson">Prioridade</Badge>
                        )}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--text-secondary)]">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        {new Date(item.created_at).toLocaleString("pt-BR")}
                      </span>
                      {ben?.contato && (
                        <span className="tabular-nums">
                          Tel: {formatarTelefoneBR(ben.contato)}
                        </span>
                      )}
                      {item.observacao && (
                        <span className="italic">Obs: {item.observacao}</span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 sm:justify-end shrink-0">
                    {canWhats && (
                      <a
                        href={buildWhatsAppUrl(
                          validDigits,
                          `Olá ${ben?.nome_responsavel ?? ""}! Aqui é da equipe do Natal Solidário Àdapo sobre a lista de espera (${
                            item.tipo === "brinquedo"
                              ? `brinquedo para ${child?.nome ?? "sua criança"}`
                              : "cesta básica"
                          }).`
                        )}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex min-h-[44px] sm:min-h-[38px] items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-secondary)] px-3 py-1.5 text-xs font-semibold text-[var(--color-success)] hover:brightness-95 transition"
                      >
                        <MessageCircle className="h-4 w-4" />
                        WhatsApp
                      </a>
                    )}

                    {item.status === "aguardando" && isAdmin && (
                      <>
                        <Button
                          variant={item.tipo === "cesta" ? "pine" : "primary"}
                          size="sm"
                          onClick={() => openConvertModal(item)}
                        >
                          <Ticket className="h-4 w-4" />
                          Converter em Senha
                        </Button>

                        <Button
                          variant="danger"
                          size="sm"
                          disabled={submitting}
                          onClick={() => setCancelingItem(item)}
                        >
                          <XCircle className="h-4 w-4" />
                          Cancelar
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Modal Radix de Conversão */}
      <Modal
        open={Boolean(convertingItem)}
        onOpenChange={(open) => {
          if (!open) setConvertingItem(null);
        }}
        title="Converter Espera em Senha"
        description={
          convertingItem
            ? `${convertingItem.beneficiarios?.nome_responsavel ?? ""}${
                convertingItem.criancas
                  ? ` • Criança: ${convertingItem.criancas.nome}`
                  : ""
              }`
            : undefined
        }
        accent={convertingItem?.tipo === "cesta" ? "pine" : "crimson"}
      >
        <form onSubmit={handleConvertTicket} className="space-y-4">
          {convertingItem?.prioridade === false && (
            <Alert variant="warning" title="Registro sem prioridade (Sobra)">
              Esta entrada foi incluída sem prioridade mesmo havendo estoque. Confirme
              se já é momento de liberar uma sobra antes de vincular a senha.
            </Alert>
          )}
          {convertingItem?.tipo === "brinquedo" && (
            <div className="space-y-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)]/70 p-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <FieldLabel htmlFor="convert-toy-band">
                    Faixa do brinquedo (estoque)
                  </FieldLabel>
                  <select
                    id="convert-toy-band"
                    value={convertFaixa}
                    onChange={(e) => setConvertFaixa(e.target.value as FaixaEtaria)}
                    className={swissSelectClass}
                  >
                    {FAIXAS_ETARIAS.map((f) => {
                      const bandTotal = (saldoAtual?.brinquedos_matriz ?? [])
                        .filter((m) => m.faixa_etaria === f)
                        .reduce((acc, m) => acc + m.disponivel, 0);
                      return (
                        <option key={f} value={f}>
                          {f} anos • {bandTotal} livre(s)
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div>
                  <FieldLabel htmlFor="convert-toy-gen">
                    Categoria / gênero do estoque
                  </FieldLabel>
                  <select
                    id="convert-toy-gen"
                    value={convertGenero}
                    onChange={(e) => setConvertGenero(e.target.value as GeneroEstoque)}
                    className={swissSelectClass}
                  >
                    {GENEROS_ESTOQUE.map((g) => {
                      const gSaldo = getToySaldoDisponivel(
                        saldoAtual,
                        convertFaixa,
                        g
                      );
                      return (
                        <option key={g} value={g}>
                          {GENERO_LABELS[g]} • saldo {gSaldo}
                        </option>
                      );
                    })}
                  </select>
                </div>
              </div>

              <p className="text-xs text-[var(--text-secondary)]">
                Saldo na categoria escolhida:{" "}
                <strong
                  className={
                    getToySaldoDisponivel(saldoAtual, convertFaixa, convertGenero) > 0
                      ? "text-[var(--color-success)]"
                      : "text-[var(--color-danger)]"
                  }
                >
                  {getToySaldoDisponivel(saldoAtual, convertFaixa, convertGenero)}
                </strong>
                {convertingItem.criancas?.faixa_etaria &&
                  convertFaixa !== convertingItem.criancas.faixa_etaria && (
                    <span className="ml-1.5 text-[var(--raw-marrom)] dark:text-[var(--raw-amarelo)] font-semibold">
                      • Outra faixa (criança: {convertingItem.criancas.faixa_etaria})
                    </span>
                  )}
              </p>
            </div>
          )}

          <div>
            <FieldLabel htmlFor="convert-ticket-number">
              Número da senha (
              {convertingItem?.tipo === "cesta" ? "Padrão C10" : "Padrão B10"})
            </FieldLabel>
            <input
              id="convert-ticket-number"
              type="text"
              autoFocus
              required
              value={ticketInput}
              onChange={(e) => setTicketInput(e.target.value.toUpperCase())}
              placeholder={convertingItem?.tipo === "cesta" ? "C10" : "B10"}
              className="min-h-[52px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-secondary)] px-4 font-mono-data text-2xl font-bold tracking-wider text-[var(--text-primary)] focus:border-[var(--color-primary)] focus:bg-[var(--bg-elevated)] focus:outline-none"
            />
            <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
              O banco valida o saldo disponível na categoria selecionada e converte este
              registro automaticamente.
            </p>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setConvertingItem(null)}>
              Voltar
            </Button>
            <Button
              type="submit"
              variant={convertingItem?.tipo === "cesta" ? "pine" : "primary"}
              disabled={
                submitting ||
                (convertingItem?.tipo === "brinquedo" &&
                  getToySaldoDisponivel(saldoAtual, convertFaixa, convertGenero) <= 0)
              }
            >
              {submitting ? "Vinculando..." : "Confirmar Vínculo"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Radix de Cancelamento FIFO */}
      <Modal
        open={Boolean(cancelingItem)}
        onOpenChange={(open) => {
          if (!open) setCancelingItem(null);
        }}
        title="Remover da Lista de Espera"
        description={
          cancelingItem
            ? `Deseja cancelar a entrada de ${
                cancelingItem.beneficiarios?.nome_responsavel ?? "família"
              } na fila de ${cancelingItem.tipo}?`
            : undefined
        }
        accent="crimson"
      >
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={() => setCancelingItem(null)}>
            Manter na Fila
          </Button>
          <Button variant="danger" disabled={submitting} onClick={confirmCancelWaitlist}>
            {submitting ? "Cancelando..." : "Confirmar Remoção"}
          </Button>
        </div>
      </Modal>
    </div>
  );
}
