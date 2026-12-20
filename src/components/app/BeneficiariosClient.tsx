"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Edit3,
  ExternalLink,
  FileSpreadsheet,
  FilterX,
  MapPin,
  MessageCircle,
  Search,
  Star,
  StickyNote,
  Trash2,
  UserCheck,
  UserPlus,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  REGIOES_CANONICAS,
  STATUS_CONTATO_META,
  STATUS_CONTATO_OPTIONS,
  type SaldoEstoqueResponse,
  type StatusContato,
} from "@/lib/domain/constants";
import {
  buildBeneficiarioWhatsAppMessage,
  buildWhatsAppUrl,
  calcularPendenciasCadastro,
  correspondeBuscaTexto,
  formatarTelefoneBR,
  isAwaitingWhatsAppConfirmation,
  normalizarTextoBusca,
  sanitizarCampoTelefone,
  traduzirErroRpc,
} from "@/lib/domain/normalizers";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { Button, buttonClasses } from "@/components/ui/Button";
import {
  FieldLabel,
  swissInputClass,
  swissSelectClass,
} from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { TopbarSlot } from "@/components/layout/HeaderSlotContext";
import {
  FamiliaFichaModal,
  type BeneficiarioCompleto,
} from "./FamiliaFichaModal";
import { ImportadorCsvModal } from "./ImportadorCsvModal";

const PAGE_SIZE = 25;

const CONTATO_FILTER_LABELS: Record<string, string> = {
  enviadas_todas: "Mensagens enviadas (todas)",
  confirmado: "Respondidas / Confirmadas",
  sem_retorno: "Enviadas sem resposta",
  contatadas: "Contatadas (WhatsApp ou presencial)",
};

const BENEFICIO_FILTER_LABELS: Record<string, string> = {
  favoritas: "Favoritos",
  pendencias: "Com pendências de validação",
  qualquer_senha: "Senhas entregues (C ou B)",
  com_senha: "Com senha de Cesta [C]",
  com_brinquedo: "Com senha de Brinquedo [B]",
  sem_senha: "Sem senha de Cesta",
  espera: "Na lista de espera",
  com_criancas: "Com crianças cadastradas",
  atencao: "Requer atenção",
};

function ActiveFilterBadge({
  label = "Ativo",
  className,
}: {
  label?: string;
  className: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white shadow-xs shrink-0 ${className}`}
    >
      <Check className="h-2.5 w-2.5 shrink-0" />
      {label}
    </span>
  );
}

export function BeneficiariosClient({
  edicaoId,
  userId,
  isAdmin,
  beneficiarios,
  saldo,
  initialBusca = "",
  initialFilter = "todos",
  initialContato = "todos",
  initialRegiao = "todas",
  initialPage = 1,
}: {
  edicaoId: string;
  userId: string;
  isAdmin: boolean;
  beneficiarios: BeneficiarioCompleto[];
  saldo: SaldoEstoqueResponse | null;
  initialBusca?: string;
  initialFilter?: string;
  initialContato?: string;
  initialRegiao?: string;
  initialPage?: number;
}) {
  const supabase = useMemo(() => createClient(), []);

  const [freshMap, setFreshMap] = useState<
    Record<string, BeneficiarioCompleto | null>
  >({});
  const [freshSaldo, setFreshSaldo] = useState<SaldoEstoqueResponse | null>(
    null
  );

  const saldoAtual = freshSaldo ?? saldo;

  const beneficiariosList = useMemo(() => {
    const keys = Object.keys(freshMap);
    if (keys.length === 0) return beneficiarios;

    const baseIds = new Set<string>();
    const merged: BeneficiarioCompleto[] = [];

    for (const b of beneficiarios) {
      baseIds.add(b.id);
      if (Object.prototype.hasOwnProperty.call(freshMap, b.id)) {
        const override = freshMap[b.id];
        if (override !== null) merged.push(override);
      } else {
        merged.push(b);
      }
    }

    let hasAdded = false;
    for (const id of keys) {
      const override = freshMap[id];
      if (override !== null && !baseIds.has(id)) {
        merged.push(override);
        hasAdded = true;
      }
    }

    if (hasAdded) {
      merged.sort((a, b) =>
        a.nome_responsavel.localeCompare(b.nome_responsavel, "pt-BR")
      );
    }
    return merged;
  }, [beneficiarios, freshMap]);

  const [busca, setBusca] = useState(initialBusca);
  const [filtroBeneficio, setFiltroBeneficio] = useState(initialFilter);
  const [filtroContato, setFiltroContato] = useState(initialContato);
  const [filtroRegiao, setFiltroRegiao] = useState(initialRegiao);
  const [page, setPage] = useState(initialPage);

  useEffect(() => {
    const params = new URLSearchParams();
    if (busca.trim()) params.set("busca", busca.trim());
    if (filtroBeneficio !== "todos") params.set("filtro", filtroBeneficio);
    if (filtroContato !== "todos") params.set("contato", filtroContato);
    if (filtroRegiao !== "todas") params.set("regiao", filtroRegiao);
    if (page > 1) params.set("pagina", String(page));
    const qs = params.toString();
    const nextUrl = qs
      ? `${window.location.pathname}?${qs}`
      : window.location.pathname;
    if (`${window.location.pathname}${window.location.search}` !== nextUrl) {
      window.history.replaceState(null, "", nextUrl);
    }
  }, [busca, filtroBeneficio, filtroContato, filtroRegiao, page]);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [openObsId, setOpenObsId] = useState<string | null>(null);
  const [showImport, setShowImport] = useState(false);
  const [showNewFamily, setShowNewFamily] = useState(false);

  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [deletingFamily, setDeletingFamily] = useState<BeneficiarioCompleto | null>(null);
  const [deletingLoading, setDeletingLoading] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    msg: string;
  } | null>(null);

  const [reservaModal, setReservaModal] = useState<{
    nome: string;
    contato: string;
    mensagem: string;
    waUrl: string;
  } | null>(null);

  const [newFamName, setNewFamName] = useState("");
  const [newFamConjuge, setNewFamConjuge] = useState("");
  const [newFamTel, setNewFamTel] = useState("");
  const [newFamRegiao, setNewFamRegiao] = useState("Novo Angelim");
  const [newFamEnd, setNewFamEnd] = useState("");
  const [creatingFam, setCreatingFam] = useState(false);
  const [dismissedObsId, setDismissedObsId] = useState<string | null>(null);

  useEffect(() => {
    if (!openObsId) return;

    const handlePointerDown = (e: PointerEvent) => {
      if (
        !(e.target instanceof Element) ||
        !e.target.closest("[data-obs-popover]")
      ) {
        setOpenObsId(null);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (document.querySelector("[data-obs-popover]:hover")) {
          setDismissedObsId(openObsId);
        }
        setOpenObsId(null);
        if (
          document.activeElement instanceof HTMLElement &&
          document.activeElement.closest("[data-obs-popover]")
        ) {
          document.activeElement.blur();
        }
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [openObsId]);

  const selected = useMemo(
    () => beneficiariosList.find((b) => b.id === selectedId) ?? null,
    [beneficiariosList, selectedId]
  );

  const existingNames = useMemo(
    () =>
      new Set(
        beneficiariosList.map((b) => normalizarTextoBusca(b.nome_responsavel))
      ),
    [beneficiariosList]
  );

  const existingPhones = useMemo(
    () =>
      new Set(
        beneficiariosList.map((b) => b.contato).filter((c): c is string => Boolean(c))
      ),
    [beneficiariosList]
  );

  const regioesDisponiveis = useMemo(() => {
    const set = new Set<string>(REGIOES_CANONICAS);
    for (const b of beneficiariosList) {
      if (b.regiao?.trim()) set.add(b.regiao.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, "pt-BR"));
  }, [beneficiariosList]);

  const indicators = useMemo(() => {
    let favoritos = 0;
    let presencial = 0;
    let enviadasTotal = 0;
    let respondidas = 0;
    let semResposta = 0;
    let senhasCesta = 0;
    let senhasBrinq = 0;

    for (const b of beneficiariosList) {
      if (b.favorito) favoritos++;
      if (b.status_contato === "contato_presencial") presencial++;
      if (
        b.status_contato === "mensagem_enviada" ||
        b.status_contato === "confirmado" ||
        b.status_contato === "sem_resposta"
      ) {
        enviadasTotal++;
      }
      if (b.status_contato === "confirmado") respondidas++;
      if (
        b.status_contato === "mensagem_enviada" ||
        b.status_contato === "sem_resposta"
      ) {
        semResposta++;
      }
      for (const s of b.senhas) {
        if (s.status === "cancelada") continue;
        if (s.tipo === "cesta") senhasCesta++;
        else if (s.tipo === "brinquedo") senhasBrinq++;
      }
    }

    return {
      total: beneficiariosList.length,
      favoritos,
      presencial,
      enviadasTotal,
      respondidas,
      semResposta,
      senhasCesta,
      senhasBrinq,
      senhasTotal: senhasCesta + senhasBrinq,
    };
  }, [beneficiariosList]);

  const filtrados = useMemo(() => {
    const q = busca.trim();
    const matched: Array<{ item: BeneficiarioCompleto; score: number }> = [];

    for (const b of beneficiariosList) {
      if (filtroContato === "enviadas_todas") {
        if (
          b.status_contato !== "mensagem_enviada" &&
          b.status_contato !== "confirmado" &&
          b.status_contato !== "sem_resposta"
        ) {
          continue;
        }
      } else if (filtroContato === "sem_retorno") {
        if (
          b.status_contato !== "mensagem_enviada" &&
          b.status_contato !== "sem_resposta"
        ) {
          continue;
        }
      } else if (filtroContato === "contatadas") {
        if (
          b.status_contato !== "mensagem_enviada" &&
          b.status_contato !== "confirmado" &&
          b.status_contato !== "contato_presencial"
        ) {
          continue;
        }
      } else if (filtroContato !== "todos" && b.status_contato !== filtroContato) {
        continue;
      }

      const activeCesta = b.senhas.some(
        (s) => s.tipo === "cesta" && s.status !== "cancelada"
      );
      const activeBrinquedo = b.senhas.some(
        (s) => s.tipo === "brinquedo" && s.status !== "cancelada"
      );
      const activeAnyTicket = activeCesta || activeBrinquedo;
      const hasEspera = b.lista_espera.some((e) => e.status === "aguardando");

      if (filtroBeneficio === "favoritas" && !b.favorito) continue;
      if (filtroBeneficio === "pendencias" && !b.pendencias_validacao) continue;
      if (filtroBeneficio === "qualquer_senha" && !activeAnyTicket) continue;
      if (filtroBeneficio === "com_senha" && !activeCesta) continue;
      if (filtroBeneficio === "com_brinquedo" && !activeBrinquedo) continue;
      if (filtroBeneficio === "sem_senha" && activeCesta) continue;
      if (filtroBeneficio === "espera" && !hasEspera) continue;
      if (filtroBeneficio === "com_criancas" && b.criancas.length === 0) continue;
      if (filtroBeneficio === "atencao" && !b.pendencias_validacao && !hasEspera) {
        continue;
      }

      if (filtroRegiao === "sem_regiao" && b.regiao) continue;
      if (
        filtroRegiao !== "todas" &&
        filtroRegiao !== "sem_regiao" &&
        b.regiao !== filtroRegiao
      ) {
        continue;
      }

      if (!q) {
        matched.push({ item: b, score: 1 });
        continue;
      }

      const score = correspondeBuscaTexto(
        q,
        [
          b.nome_responsavel,
          b.nome_conjuge,
          ...b.criancas.map((c) => c.nome),
          b.endereco,
          b.regiao,
          b.referencia_contato,
          b.codigo_legado,
          ...b.senhas.map((s) => s.numero_senha),
        ],
        [b.contato, b.contato_secundario]
      );
      if (score > 0) {
        matched.push({ item: b, score });
      }
    }

    if (q) {
      matched.sort(
        (a, b) =>
          b.score - a.score ||
          a.item.nome_responsavel.localeCompare(b.item.nome_responsavel, "pt-BR")
      );
    }

    return matched.map((m) => m.item);
  }, [beneficiariosList, busca, filtroContato, filtroBeneficio, filtroRegiao]);

  const totalPages = Math.max(1, Math.ceil(filtrados.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filtrados.slice(start, start + PAGE_SIZE);
  }, [filtrados, safePage]);

  const hasActiveFilters =
    busca.trim() !== "" ||
    filtroBeneficio !== "todos" ||
    filtroContato !== "todos" ||
    filtroRegiao !== "todas";

  function clearFilters() {
    setBusca("");
    setFiltroBeneficio("todos");
    setFiltroContato("todos");
    setFiltroRegiao("todas");
    setPage(1);
  }

  function toggleBeneficioFilter(value: string) {
    setFiltroBeneficio((prev) => (prev === value ? "todos" : value));
    setFiltroContato("todos");
    setPage(1);
  }

  function toggleContatoFilter(value: string) {
    setFiltroContato((prev) => (prev === value ? "todos" : value));
    setFiltroBeneficio("todos");
    setPage(1);
  }

  const contatoChipLabel =
    CONTATO_FILTER_LABELS[filtroContato] ??
    STATUS_CONTATO_META[filtroContato as StatusContato]?.label ??
    filtroContato;
  const beneficioChipLabel =
    BENEFICIO_FILTER_LABELS[filtroBeneficio] ?? filtroBeneficio;

  const isEnviadasGroupActive =
    filtroContato === "enviadas_todas" ||
    filtroContato === "confirmado" ||
    filtroContato === "sem_retorno" ||
    filtroContato === "mensagem_enviada" ||
    filtroContato === "sem_resposta";
  const isEnviadasWarningActive =
    filtroContato === "sem_retorno" || filtroContato === "sem_resposta";

  const isSenhasGroupActive =
    filtroBeneficio === "qualquer_senha" ||
    filtroBeneficio === "com_senha" ||
    filtroBeneficio === "com_brinquedo";

  const inactiveCardStyle = hasActiveFilters
    ? "border-[var(--border-default)] bg-[var(--bg-elevated)] opacity-75 hover:opacity-100 hover:border-[var(--border-strong)]"
    : "border-[var(--border-default)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)]";

  async function handleReservarWhatsApp(b: BeneficiarioCompleto) {
    setFeedback(null);
    setLoadingId(b.id);
    const { data, error } = await supabase.rpc("reservar_chamamento_whatsapp", {
      p_beneficiario_id: b.id,
    });
    setLoadingId(null);

    if (error) {
      setFeedback({ type: "err", msg: traduzirErroRpc(error.message) });
      const { data: latest } = await supabase
        .from("beneficiarios")
        .select("*, criancas(*), senhas(*), lista_espera(*)")
        .eq("id", b.id)
        .single();
      if (latest) {
        setFreshMap((prev) => ({
          ...prev,
          [b.id]: latest as unknown as BeneficiarioCompleto,
        }));
      }
      return;
    }

    const res = data as {
      nome_responsavel: string;
      contato: string;
      mensagem_preenchida: string;
    };
    const waUrl = buildWhatsAppUrl(res.contato, res.mensagem_preenchida);

    setFreshMap((prev) => ({
      ...prev,
      [b.id]: {
        ...b,
        status_contato: "mensagem_enviada",
        ultimo_contato_em: new Date().toISOString(),
        ultimo_contato_por: userId,
      },
    }));

    setReservaModal({
      nome: res.nome_responsavel,
      contato: res.contato,
      mensagem: res.mensagem_preenchida,
      waUrl,
    });
  }

  async function handleUpdateStatus(id: string, novoStatus: StatusContato) {
    setFeedback(null);
    const currentRow = beneficiariosList.find((b) => b.id === id);
    const hadOverride = Object.prototype.hasOwnProperty.call(freshMap, id);
    const prevOverride = freshMap[id];

    const nowIso = new Date().toISOString();
    const patch =
      novoStatus === "aguardando_contato"
        ? {
            status_contato: novoStatus,
            ultimo_contato_em: null,
            ultimo_contato_por: null,
          }
        : {
            status_contato: novoStatus,
            ultimo_contato_em: nowIso,
            ultimo_contato_por: userId,
          };

    if (currentRow) {
      const nextPend = calcularPendenciasCadastro({
        nome_responsavel: currentRow.nome_responsavel,
        endereco: currentRow.endereco,
        contato: currentRow.contato,
        referencia_contato: currentRow.referencia_contato,
        status_contato: novoStatus,
        criancas: currentRow.criancas,
      });
      setFreshMap((prev) => ({
        ...prev,
        [id]: {
          ...currentRow,
          ...patch,
          pendencias_validacao: nextPend.length ? nextPend.join("; ") : null,
        },
      }));
    }

    const { data, error } = await supabase
      .from("beneficiarios")
      .update(patch)
      .eq("id", id)
      .select("*, criancas(*), senhas(*), lista_espera(*)")
      .single();

    if (error) {
      setFreshMap((prev) => {
        const next = { ...prev };
        if (hadOverride) {
          next[id] = prevOverride;
        } else {
          delete next[id];
        }
        return next;
      });
      setFeedback({ type: "err", msg: traduzirErroRpc(error.message) });
      return;
    }

    if (data) {
      setFreshMap((prev) => ({
        ...prev,
        [id]: data as unknown as BeneficiarioCompleto,
      }));
    }
    setFeedback({
      type: "ok",
      msg:
        novoStatus === "aguardando_contato"
          ? 'Status revertido para "Aguardando contato".'
          : `Status atualizado para "${STATUS_CONTATO_META[novoStatus].label}".`,
    });
  }

  async function handleConfirmDeleteFamily() {
    if (!deletingFamily) return;
    setDeletingLoading(true);
    setFeedback(null);
    const { error } = await supabase.rpc("excluir_beneficiario", {
      p_beneficiario_id: deletingFamily.id,
    });
    setDeletingLoading(false);

    if (error) {
      setFeedback({ type: "err", msg: traduzirErroRpc(error.message) });
      setDeletingFamily(null);
      return;
    }

    const removedId = deletingFamily.id;
    const removedName = deletingFamily.nome_responsavel;
    if (selectedId === removedId) setSelectedId(null);
    setDeletingFamily(null);
    setFreshMap((prev) => ({ ...prev, [removedId]: null }));
    setFeedback({
      type: "ok",
      msg: `Cadastro da família "${removedName}" removido permanentemente.`,
    });
  }

  async function handleToggleFavorito(b: BeneficiarioCompleto) {
    setFeedback(null);
    const nextVal = !b.favorito;
    const hadOverride = Object.prototype.hasOwnProperty.call(freshMap, b.id);
    const prevOverride = freshMap[b.id];

    setFreshMap((prev) => ({
      ...prev,
      [b.id]: { ...b, favorito: nextVal },
    }));

    const { error } = await supabase
      .from("beneficiarios")
      .update({ favorito: nextVal })
      .eq("id", b.id);

    if (error) {
      setFreshMap((prev) => {
        const next = { ...prev };
        if (hadOverride) {
          next[b.id] = prevOverride;
        } else {
          delete next[b.id];
        }
        return next;
      });
      setFeedback({ type: "err", msg: traduzirErroRpc(error.message) });
      return;
    }
  }

  async function handleCreateFamily(e: React.FormEvent) {
    e.preventDefault();
    if (!newFamName.trim()) return;
    setCreatingFam(true);
    const tel = sanitizarCampoTelefone(newFamTel);
    const pendencias = calcularPendenciasCadastro({
      nome_responsavel: newFamName,
      endereco: newFamEnd,
      contato: tel.contato,
      referencia_contato: tel.referenciaContato,
      status_contato: tel.statusSugerido,
    });
    const { data, error } = await supabase
      .from("beneficiarios")
      .insert({
        edicao_id: edicaoId,
        nome_responsavel: newFamName.trim(),
        nome_conjuge: newFamConjuge.trim() || null,
        contato: tel.contato,
        referencia_contato: tel.referenciaContato,
        regiao: newFamRegiao || null,
        endereco: newFamEnd.trim() || null,
        status_contato: tel.statusSugerido,
        pendencias_validacao: pendencias.length ? pendencias.join("; ") : null,
      })
      .select("*, criancas(*), senhas(*), lista_espera(*)")
      .single();
    setCreatingFam(false);
    if (error) {
      setFeedback({ type: "err", msg: traduzirErroRpc(error.message) });
      return;
    }
    if (data) {
      const created = data as unknown as BeneficiarioCompleto;
      setFreshMap((prev) => ({ ...prev, [created.id]: created }));
    }
    setShowNewFamily(false);
    setNewFamName("");
    setNewFamConjuge("");
    setNewFamTel("");
    setNewFamEnd("");
    setFeedback({ type: "ok", msg: "Família cadastrada na edição ativa." });
  }

  return (
    <div className="space-y-4">
      <TopbarSlot
        subtitle={`Saldo: ${saldoAtual?.cestas.disponivel ?? 0} cestas • ${saldoAtual?.brinquedos_total.disponivel ?? 0} brinquedos`}
        actions={
          isAdmin ? (
            <div className="grid grid-cols-2 sm:flex w-full sm:w-auto items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setShowImport(true)}
                aria-label="Importar planilha CSV ou Excel"
                title="Importar CSV/Excel"
              >
                <FileSpreadsheet className="h-4 w-4 text-[var(--color-success)] shrink-0" />
                <span>Importar</span>
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => setShowNewFamily(true)}
                aria-label="Cadastrar nova família"
              >
                <UserPlus className="h-4 w-4 shrink-0" />
                <span>Nova Família</span>
              </Button>
            </div>
          ) : undefined
        }
      />

      {feedback && (
        <Alert
          variant={feedback.type === "ok" ? "success" : "error"}
          onClose={() => setFeedback(null)}
        >
          {feedback.msg}
        </Alert>
      )}

      {/* Faixa de 5 Indicadores Clicáveis */}
      <section
        aria-label="Indicadores rápidos de famílias e contato"
        className="grid grid-cols-2 sm:grid-cols-6 lg:grid-cols-12 gap-2.5"
      >
        {/* 1. Total de Famílias */}
        <button
          type="button"
          aria-pressed={!hasActiveFilters}
          onClick={clearFilters}
          className={`sm:col-span-2 lg:col-span-2 rounded-2xl p-3.5 text-left transition-all cursor-pointer card-contrast flex flex-col justify-between ${!hasActiveFilters
              ? "border-2 border-[var(--color-primary)] bg-[var(--color-primary-soft)] shadow-md ring-2 ring-white/85"
              : `border ${inactiveCardStyle}`
            }`}
        >
          <div className="flex items-start justify-between gap-1.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] leading-tight">
              Total de Famílias
            </p>
            {!hasActiveFilters && (
              <ActiveFilterBadge className="bg-[var(--color-primary)]" />
            )}
          </div>
          <p className="mt-1 font-display text-2xl font-extrabold text-[var(--text-primary)] tabular-nums">
            {indicators.total}
          </p>
        </button>

        {/* 2. Favoritos */}
        <button
          type="button"
          aria-pressed={filtroBeneficio === "favoritas"}
          onClick={() => toggleBeneficioFilter("favoritas")}
          title={
            filtroBeneficio === "favoritas"
              ? "Clique para remover o filtro Favoritos"
              : "Filtrar famílias favoritas"
          }
          className={`sm:col-span-2 lg:col-span-2 rounded-2xl p-3.5 text-left transition-all cursor-pointer card-contrast flex flex-col justify-between ${filtroBeneficio === "favoritas"
              ? "border-2 border-amber-500 bg-[var(--color-warning-soft)] shadow-md ring-2 ring-amber-300/60"
              : `border ${inactiveCardStyle}`
            }`}
        >
          <div className="flex items-start justify-between gap-1.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] inline-flex items-center gap-1 leading-tight">
              <Star className="h-3 w-3 text-amber-500 fill-amber-500 shrink-0" />
              Favoritos
            </p>
            {filtroBeneficio === "favoritas" && (
              <ActiveFilterBadge className="bg-amber-700" />
            )}
          </div>
          <p className="mt-1 font-display text-2xl font-extrabold text-[var(--text-primary)] tabular-nums">
            {indicators.favoritos}
          </p>
        </button>

        {/* 3. Contato Presencial */}
        <button
          type="button"
          aria-pressed={filtroContato === "contato_presencial"}
          onClick={() => toggleContatoFilter("contato_presencial")}
          title={
            filtroContato === "contato_presencial"
              ? "Clique para remover o filtro Contato Presencial"
              : "Filtrar famílias com contato presencial"
          }
          className={`col-span-2 sm:col-span-2 lg:col-span-2 rounded-2xl p-3.5 text-left transition-all cursor-pointer card-contrast flex flex-col justify-between ${filtroContato === "contato_presencial"
              ? "border-2 border-[var(--color-primary)] bg-[var(--color-primary-soft)] shadow-md ring-2 ring-white/85"
              : `border ${inactiveCardStyle}`
            }`}
        >
          <div className="flex items-start justify-between gap-1.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] inline-flex items-center gap-1 leading-tight">
              <UserCheck className="h-3 w-3 text-[var(--color-primary)] shrink-0" />
              Contato Presencial
            </p>
            {filtroContato === "contato_presencial" && (
              <ActiveFilterBadge className="bg-[var(--color-primary)]" />
            )}
          </div>
          <p className="mt-1 font-display text-2xl font-extrabold text-[var(--text-primary)] tabular-nums">
            {indicators.presencial}
          </p>
        </button>

        {/* 4. Mensagens Enviadas (Respondidas / Sem resposta) */}
        <div
          className={`col-span-2 sm:col-span-3 lg:col-span-3 rounded-2xl p-3.5 transition-all card-contrast flex flex-col justify-between ${isEnviadasGroupActive
              ? isEnviadasWarningActive
                ? "border-2 border-amber-600 bg-[var(--color-warning-soft)] shadow-md ring-2 ring-amber-400/50"
                : "border-2 border-[var(--color-success)] bg-emerald-50 dark:bg-emerald-950/35 shadow-md ring-2 ring-[var(--color-success)]/35"
              : `border ${inactiveCardStyle}`
            }`}
        >
          <button
            type="button"
            aria-pressed={filtroContato === "enviadas_todas"}
            onClick={() => toggleContatoFilter("enviadas_todas")}
            title={
              filtroContato === "enviadas_todas"
                ? "Clique para limpar filtro de mensagens enviadas"
                : "Filtrar todas as famílias com mensagem enviada"
            }
            className={`w-full text-left cursor-pointer group rounded-xl p-1.5 -m-1.5 mb-0.5 transition ${filtroContato === "enviadas_todas"
                ? "bg-[var(--color-success)]/12 border border-[var(--color-success)]/45"
                : "hover:bg-[var(--bg-secondary)]/80 border border-transparent"
              }`}
          >
            <div className="flex items-start justify-between gap-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] group-hover:text-[var(--text-primary)] transition inline-flex items-center gap-1 leading-tight">
                <MessageCircle className="h-3 w-3 text-[var(--color-success)] shrink-0" />
                Mensagens Enviadas
              </p>
              {isEnviadasGroupActive && (
                <ActiveFilterBadge
                  label={
                    filtroContato === "confirmado"
                      ? "Respondidas"
                      : isEnviadasWarningActive
                        ? "Sem resp."
                        : "Filtrando"
                  }
                  className={
                    isEnviadasWarningActive
                      ? "bg-amber-700"
                      : "bg-[var(--color-success)]"
                  }
                />
              )}
            </div>
            <p className="mt-0.5 font-display text-2xl font-extrabold text-[var(--text-primary)] tabular-nums">
              {indicators.enviadasTotal}
            </p>
          </button>

          <div className="mt-2 grid grid-cols-2 gap-1.5">
            <button
              type="button"
              aria-pressed={filtroContato === "confirmado"}
              onClick={() => toggleContatoFilter("confirmado")}
              className={`min-h-[44px] sm:min-h-[36px] rounded-xl px-2 py-1 text-[11px] font-bold flex items-center justify-between gap-1 border transition-all cursor-pointer ${filtroContato === "confirmado"
                  ? "border-[var(--color-success)] bg-[var(--color-success)] text-white shadow-sm ring-2 ring-[var(--color-success)]/40 ring-offset-1"
                  : "border-[var(--border-default)] bg-[var(--bg-secondary)] text-[var(--color-success)] hover:border-[var(--color-success)]/50"
                }`}
            >
              <span className="inline-flex items-center gap-1 truncate">
                {filtroContato === "confirmado" && (
                  <Check className="h-3 w-3 shrink-0" />
                )}
                <span className="truncate">Respondidas</span>
              </span>
              <span className="tabular-nums font-extrabold">{indicators.respondidas}</span>
            </button>

            <button
              type="button"
              aria-pressed={filtroContato === "sem_retorno"}
              onClick={() => toggleContatoFilter("sem_retorno")}
              className={`min-h-[44px] sm:min-h-[36px] rounded-xl px-2 py-1 text-[11px] font-bold flex items-center justify-between gap-1 border transition-all cursor-pointer ${filtroContato === "sem_retorno"
                  ? "border-amber-700 bg-amber-700 text-white shadow-sm ring-2 ring-amber-500/40 ring-offset-1"
                  : "border-[var(--border-default)] bg-[var(--bg-secondary)] text-[var(--raw-marrom)] dark:text-[var(--raw-amarelo)] hover:border-amber-500/50"
                }`}
            >
              <span className="inline-flex items-center gap-1 truncate">
                {filtroContato === "sem_retorno" && (
                  <Check className="h-3 w-3 shrink-0" />
                )}
                <span className="truncate">Sem resp.</span>
              </span>
              <span className="tabular-nums font-extrabold">{indicators.semResposta}</span>
            </button>
          </div>
        </div>

        {/* 5. Senhas Entregues (Cestas / Brinquedos) */}
        <div
          className={`col-span-2 sm:col-span-3 lg:col-span-3 rounded-2xl p-3.5 transition-all card-contrast flex flex-col justify-between ${isSenhasGroupActive
              ? filtroBeneficio === "com_senha"
                ? "border-2 border-[var(--color-success)] bg-emerald-50 dark:bg-emerald-950/35 shadow-md ring-2 ring-[var(--color-success)]/35"
                : "border-2 border-[var(--color-primary)] bg-[var(--color-primary-soft)] shadow-md ring-2 ring-white/85"
              : `border ${inactiveCardStyle}`
            }`}
        >
          <button
            type="button"
            aria-pressed={filtroBeneficio === "qualquer_senha"}
            onClick={() => toggleBeneficioFilter("qualquer_senha")}
            title={
              filtroBeneficio === "qualquer_senha"
                ? "Clique para limpar filtro de senhas entregues"
                : "Filtrar famílias com alguma senha vinculada"
            }
            className={`w-full text-left cursor-pointer group rounded-xl p-1.5 -m-1.5 mb-0.5 transition ${filtroBeneficio === "qualquer_senha"
                ? "bg-[var(--color-primary)]/12 border border-[var(--color-primary)]/35"
                : "hover:bg-[var(--bg-secondary)]/80 border border-transparent"
              }`}
          >
            <div className="flex items-start justify-between gap-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] group-hover:text-[var(--text-primary)] transition leading-tight">
                Senhas Entregues
              </p>
              {isSenhasGroupActive && (
                <ActiveFilterBadge
                  label={
                    filtroBeneficio === "com_senha"
                      ? "Cestas"
                      : filtroBeneficio === "com_brinquedo"
                        ? "Brinq."
                        : "Filtrando"
                  }
                  className={
                    filtroBeneficio === "com_senha"
                      ? "bg-[var(--color-success)]"
                      : "bg-[var(--color-primary)]"
                  }
                />
              )}
            </div>
            <p className="mt-0.5 font-display text-2xl font-extrabold text-[var(--color-primary)] tabular-nums">
              {indicators.senhasTotal}
            </p>
          </button>

          <div className="mt-2 grid grid-cols-2 gap-1.5">
            <button
              type="button"
              aria-pressed={filtroBeneficio === "com_senha"}
              onClick={() => toggleBeneficioFilter("com_senha")}
              className={`min-h-[44px] sm:min-h-[36px] rounded-xl px-2 py-1 text-[11px] font-bold flex items-center justify-between gap-1 border transition-all cursor-pointer ${filtroBeneficio === "com_senha"
                  ? "border-[var(--color-success)] bg-[var(--color-success)] text-white shadow-sm ring-2 ring-[var(--color-success)]/40 ring-offset-1"
                  : "border-[var(--border-default)] bg-[var(--bg-secondary)] text-[var(--color-success)] hover:border-[var(--color-success)]/50"
                }`}
            >
              <span className="inline-flex items-center gap-1 truncate">
                {filtroBeneficio === "com_senha" && (
                  <Check className="h-3 w-3 shrink-0" />
                )}
                <span className="truncate">Cestas</span>
              </span>
              <span className="tabular-nums font-extrabold">{indicators.senhasCesta}</span>
            </button>

            <button
              type="button"
              aria-pressed={filtroBeneficio === "com_brinquedo"}
              onClick={() => toggleBeneficioFilter("com_brinquedo")}
              className={`min-h-[44px] sm:min-h-[36px] rounded-xl px-2 py-1 text-[11px] font-bold flex items-center justify-between gap-1 border transition-all cursor-pointer ${filtroBeneficio === "com_brinquedo"
                  ? "border-[var(--color-primary)] bg-[var(--color-primary)] text-white shadow-sm ring-2 ring-[var(--color-primary)]/40 ring-offset-1"
                  : "border-[var(--border-default)] bg-[var(--bg-secondary)] text-[var(--color-primary)] hover:border-[var(--color-primary)]/50"
                }`}
            >
              <span className="inline-flex items-center gap-1 truncate">
                {filtroBeneficio === "com_brinquedo" && (
                  <Check className="h-3 w-3 shrink-0" />
                )}
                <span className="truncate">Brinq.</span>
              </span>
              <span className="tabular-nums font-extrabold">{indicators.senhasBrinq}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Barra Única de Filtros Combinados */}
      <section
        aria-label="Filtros combinados de famílias e envios"
        className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-4 shadow-[var(--shadow-card)] card-contrast space-y-3"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
          <div className="lg:col-span-4">
            <FieldLabel htmlFor="unificado-busca">
              Buscar família, criança, endereço ou senha
            </FieldLabel>
            <div className="relative">
              <Search
                aria-hidden="true"
                className="h-4 w-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2"
              />
              <input
                id="unificado-busca"
                type="search"
                value={busca}
                onChange={(e) => {
                  setBusca(e.target.value);
                  setPage(1);
                }}
                placeholder="Nome, criança, endereço, telefone, C10/B10..."
                className={`${swissInputClass} pl-10`}
              />
            </div>
          </div>

          <div className="lg:col-span-3">
            <FieldLabel htmlFor="unificado-contato">Envio WhatsApp</FieldLabel>
            <select
              id="unificado-contato"
              value={filtroContato}
              onChange={(e) => {
                setFiltroContato(e.target.value);
                setPage(1);
              }}
              className={swissSelectClass}
            >
              <option value="todos">Todos os status de envio</option>
              <option value="enviadas_todas">Mensagens enviadas (todas)</option>
              <option value="sem_retorno">Msg. enviada / Sem resposta</option>
              <option value="contatadas">Já contatadas (Zap, Confirmadas ou Presencial)</option>
              {STATUS_CONTATO_OPTIONS.map((st) => (
                <option key={st} value={st}>
                  {STATUS_CONTATO_META[st].label}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-3">
            <FieldLabel htmlFor="unificado-beneficio">Cadastro / Benefício</FieldLabel>
            <select
              id="unificado-beneficio"
              value={filtroBeneficio}
              onChange={(e) => {
                setFiltroBeneficio(e.target.value);
                setPage(1);
              }}
              className={swissSelectClass}
            >
              <option value="todos">Todas as famílias</option>
              <option value="favoritas">Somente Favoritas</option>
              <option value="qualquer_senha">Com senha entregue (C ou B)</option>
              <option value="com_senha">Com Senha C (Cesta)</option>
              <option value="com_brinquedo">Com Senha B (Brinquedo)</option>
              <option value="sem_senha">Sem Senha C vinculada</option>
              <option value="com_criancas">Com crianças cadastradas</option>
              <option value="pendencias">Com pendências para revisão</option>
              <option value="espera">Em lista de espera ativa</option>
              <option value="atencao">Pendências ou lista de espera</option>
            </select>
          </div>

          <div className="lg:col-span-2">
            <FieldLabel htmlFor="unificado-regiao">Região</FieldLabel>
            <select
              id="unificado-regiao"
              value={filtroRegiao}
              onChange={(e) => {
                setFiltroRegiao(e.target.value);
                setPage(1);
              }}
              className={swissSelectClass}
            >
              <option value="todas">Todas regiões</option>
              <option value="sem_regiao">Sem região</option>
              {regioesDisponiveis.map((reg) => (
                <option key={reg} value={reg}>
                  {reg}
                </option>
              ))}
            </select>
          </div>
        </div>

        {hasActiveFilters && (
          <div
            aria-live="polite"
            className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--color-primary)]/25 bg-[var(--color-primary-soft)]/60 px-3 py-2 text-xs"
          >
            <span className="font-extrabold uppercase tracking-wider text-[10px] text-[var(--color-primary)]">
              Filtro ativo:
            </span>
            {busca.trim() !== "" && (
              <button
                type="button"
                onClick={() => {
                  setBusca("");
                  setPage(1);
                }}
                className="min-h-[44px] sm:min-h-[30px] inline-flex items-center gap-1.5 rounded-full border border-[var(--color-primary)]/35 bg-[var(--bg-elevated)] px-3 py-1 font-bold text-[var(--text-primary)] hover:border-[var(--color-primary)] cursor-pointer"
              >
                <span>Busca: &ldquo;{busca.trim()}&rdquo;</span>
                <X className="h-3.5 w-3.5 text-[var(--color-primary)]" />
              </button>
            )}
            {filtroContato !== "todos" && (
              <button
                type="button"
                onClick={() => {
                  setFiltroContato("todos");
                  setPage(1);
                }}
                className={`min-h-[44px] sm:min-h-[30px] inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-bold text-white shadow-xs cursor-pointer ${isEnviadasWarningActive
                    ? "bg-amber-700 hover:bg-amber-800"
                    : isEnviadasGroupActive
                      ? "bg-[var(--color-success)] hover:opacity-90"
                      : "bg-[var(--color-primary)] hover:opacity-90"
                  }`}
              >
                <span>Contato: {contatoChipLabel}</span>
                <X className="h-3.5 w-3.5" />
              </button>
            )}
            {filtroBeneficio !== "todos" && (
              <button
                type="button"
                onClick={() => {
                  setFiltroBeneficio("todos");
                  setPage(1);
                }}
                className={`min-h-[44px] sm:min-h-[30px] inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-bold text-white shadow-xs cursor-pointer ${filtroBeneficio === "favoritas"
                    ? "bg-amber-700 hover:bg-amber-800"
                    : filtroBeneficio === "com_senha"
                      ? "bg-[var(--color-success)] hover:opacity-90"
                      : "bg-[var(--color-primary)] hover:opacity-90"
                  }`}
              >
                <span>Filtro: {beneficioChipLabel}</span>
                <X className="h-3.5 w-3.5" />
              </button>
            )}
            {filtroRegiao !== "todas" && (
              <button
                type="button"
                onClick={() => {
                  setFiltroRegiao("todas");
                  setPage(1);
                }}
                className="min-h-[44px] sm:min-h-[30px] inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-1 font-bold text-[var(--text-primary)] hover:border-[var(--color-primary)] cursor-pointer"
              >
                <span>
                  Região: {filtroRegiao === "sem_regiao" ? "Sem região" : filtroRegiao}
                </span>
                <X className="h-3.5 w-3.5 text-[var(--color-primary)]" />
              </button>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-[var(--text-secondary)]">
          <span className="tabular-nums font-semibold">
            {filtrados.length === 0
              ? "Nenhuma família encontrada"
              : `Exibindo ${(safePage - 1) * PAGE_SIZE + 1}–${Math.min(
                safePage * PAGE_SIZE,
                filtrados.length
              )} de ${filtrados.length} famílias`}
          </span>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="min-h-[44px] sm:min-h-[34px] inline-flex items-center gap-1.5 rounded-full border border-[var(--color-primary)]/30 bg-[var(--color-primary-soft)] px-3 py-1 font-bold text-[var(--color-primary)] hover:bg-[var(--color-primary)] hover:text-white transition cursor-pointer"
            >
              <FilterX className="h-3.5 w-3.5" />
              Limpar filtros
            </button>
          )}
        </div>
      </section>

      {/* Lista Densa em 6 Colunas (overflow-visible para o tooltip flutuante de observação) */}
      <section
        aria-label="Lista de famílias"
        className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elevated)] shadow-[var(--shadow-card)] card-contrast overflow-visible"
      >
        <div className="hidden lg:grid lg:grid-cols-[minmax(0,2.2fr)_minmax(0,1.7fr)_minmax(0,1.3fr)_minmax(0,1.4fr)_minmax(0,1.1fr)_minmax(0,1.8fr)] gap-3 rounded-t-2xl border-b border-[var(--border-default)] bg-[var(--bg-secondary)]/80 px-5 py-2.5 text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
          <div>Família &amp; Crianças</div>
          <div>Endereço</div>
          <div>WhatsApp</div>
          <div>Status do Envio</div>
          <div>Senhas</div>
          <div className="text-right">Ações</div>
        </div>

        {pageItems.length === 0 ? (
          <div className="p-8 text-center text-sm text-[var(--text-secondary)]">
            Nenhuma família corresponde aos filtros selecionados.
          </div>
        ) : (
          <div className="divide-y divide-[var(--border-default)]">
            {pageItems.map((b) => {
              const senhasCesta = b.senhas.filter(
                (s) => s.tipo === "cesta" && s.status !== "cancelada"
              );
              const senhasBrinq = b.senhas.filter(
                (s) => s.tipo === "brinquedo" && s.status !== "cancelada"
              );
              const esperasAtivas = b.lista_espera.filter(
                (e) => e.status === "aguardando"
              );
              const hasSpecial = b.criancas.some((c) =>
                Boolean(c.necessidade_especial?.trim())
              );

              const temZapValido = Boolean(b.contato && b.contato.length >= 10);
              const podeReservar =
                b.status_contato === "aguardando_contato" && temZapValido;

              const statusMeta =
                STATUS_CONTATO_META[b.status_contato as StatusContato] ??
                STATUS_CONTATO_META.aguardando_contato;

              const childrenText = b.criancas
                .map((c) => (c.idade !== null ? `${c.nome} (${c.idade}a)` : c.nome))
                .join(", ");

              return (
                <div
                  key={b.id}
                  className={`grid grid-cols-1 lg:grid-cols-[minmax(0,2.2fr)_minmax(0,1.7fr)_minmax(0,1.3fr)_minmax(0,1.4fr)_minmax(0,1.1fr)_minmax(0,1.8fr)] gap-3 px-4 sm:px-5 py-3.5 items-center hover:bg-[var(--bg-secondary)]/45 transition ${b.favorito ? "bg-amber-500/[0.04]" : ""
                    }`}
                >
                  {/* Coluna 1: Favorito + Responsável + Crianças abaixo */}
                  <div className="min-w-0 flex items-start gap-2">
                    <button
                      type="button"
                      disabled={loadingId === b.id}
                      onClick={() => handleToggleFavorito(b)}
                      aria-label={
                        b.favorito
                          ? `Remover ${b.nome_responsavel} dos favoritos`
                          : `Marcar ${b.nome_responsavel} como favorita`
                      }
                      aria-pressed={Boolean(b.favorito)}
                      title={b.favorito ? "Remover dos favoritos" : "Favoritar família"}
                      className="-ml-2 -mt-1.5 lg:m-0 inline-flex h-11 w-11 lg:h-7 lg:w-7 shrink-0 items-center justify-center rounded-xl hover:bg-[var(--bg-secondary)] transition cursor-pointer"
                    >
                      <Star
                        className={`h-4 w-4 transition ${b.favorito
                            ? "text-amber-500 fill-amber-500"
                            : "text-[var(--text-muted)] hover:text-amber-500"
                          }`}
                      />
                    </button>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h2 className="font-bold text-sm text-[var(--text-primary)] leading-snug lg:truncate">
                          {b.nome_responsavel}
                        </h2>
                        {b.status_contato === "confirmado" && (
                          <Badge tone="success">
                            <CheckCircle2 className="h-3 w-3" />
                            Confirmada
                          </Badge>
                        )}
                        {b.pendencias_validacao && (
                          <span title={b.pendencias_validacao} className="inline-flex">
                            <Badge tone="warning">Revisar</Badge>
                          </span>
                        )}
                        {hasSpecial && <Badge tone="crimson">Prioridade</Badge>}
                      </div>

                      {b.criancas.length > 0 && (
                        <p
                          className="mt-1 text-xs font-medium text-[var(--text-secondary)] leading-relaxed lg:truncate"
                          title={childrenText}
                        >
                          Crianças: {childrenText}
                        </p>
                      )}

                      {b.nome_conjuge && (
                        <p className="mt-0.5 text-[11px] text-[var(--text-muted)] leading-snug lg:truncate">
                          Cônjuge: {b.nome_conjuge}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Coluna 2: Endereço & Região */}
                  <div className="min-w-0">
                    <p
                      className="text-xs font-medium text-[var(--text-primary)] leading-snug lg:line-clamp-2"
                      title={b.endereco ?? undefined}
                    >
                      {b.endereco?.trim() || "Endereço não informado"}
                    </p>
                    <p className="mt-0.5 text-[11px] font-semibold text-[var(--text-secondary)] inline-flex items-center gap-1 max-w-full">
                      <MapPin className="h-3 w-3 text-[var(--color-primary)] shrink-0" />
                      <span className="lg:truncate">{b.regiao ?? "Sem região"}</span>
                    </p>
                  </div>

                  {/* Coluna 3: WhatsApp */}
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[var(--text-primary)] tabular-nums lg:truncate">
                      {formatarTelefoneBR(b.contato)}
                    </p>
                    {b.referencia_contato && (
                      <p className="text-[11px] text-[var(--color-success)] font-medium leading-snug lg:truncate">
                        Recado: {b.referencia_contato}
                      </p>
                    )}
                  </div>

                  {/* Coluna 4: Atualização rápida / reversão de status */}
                  <div>
                    <select
                      aria-label={`Atualizar status de envio de ${b.nome_responsavel}`}
                      disabled={loadingId === b.id}
                      value={b.status_contato}
                      onChange={(e) =>
                        handleUpdateStatus(b.id, e.target.value as StatusContato)
                      }
                      className={`min-h-[44px] lg:min-h-[36px] w-full rounded-xl border px-3 lg:px-2.5 py-1.5 lg:py-1 text-sm lg:text-xs font-semibold focus:border-[var(--color-primary)] focus:outline-none cursor-pointer ${b.status_contato === "confirmado"
                          ? "border-[var(--color-success)]/50 bg-[var(--color-success-soft)] text-[var(--color-success)]"
                          : b.status_contato === "sem_resposta"
                            ? "border-amber-500/40 bg-[var(--color-warning-soft)] text-[var(--raw-marrom)] dark:text-[var(--raw-amarelo)]"
                            : b.status_contato === "numero_invalido"
                              ? "border-[var(--color-danger)]/40 bg-[var(--color-danger-soft)] text-[var(--color-danger)]"
                              : "border-[var(--border-default)] bg-[var(--bg-secondary)] text-[var(--text-primary)]"
                        }`}
                      title={
                        b.status_contato === "mensagem_enviada"
                          ? "Altere para 'Aguardando contato' caso queira reverter o envio"
                          : `Situação atual: ${statusMeta.label}`
                      }
                    >
                      {STATUS_CONTATO_OPTIONS.map((st) => (
                        <option key={st} value={st}>
                          {STATUS_CONTATO_META[st].label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Coluna 5: Senhas / Espera */}
                  <div className="flex flex-wrap items-center gap-1">
                    {senhasCesta.map((sc) => (
                      <Badge key={sc.id} tone="pine">
                        {sc.numero_senha}
                      </Badge>
                    ))}
                    {senhasBrinq.slice(0, 2).map((sb) => (
                      <Badge key={sb.id} tone="crimson">
                        {sb.numero_senha}
                      </Badge>
                    ))}
                    {senhasBrinq.length > 2 && (
                      <Badge tone="neutral">+{senhasBrinq.length - 2}</Badge>
                    )}
                    {esperasAtivas.length > 0 && (
                      <Badge tone="warning">
                        Espera ({esperasAtivas.length})
                        {esperasAtivas.every((e) => e.prioridade === false)
                          ? " • Sobra"
                          : ""}
                      </Badge>
                    )}
                    {senhasCesta.length === 0 &&
                      senhasBrinq.length === 0 &&
                      esperasAtivas.length === 0 && (
                        <span className="text-xs text-[var(--text-muted)]">Sem senha</span>
                      )}
                  </div>

                  {/* Coluna 6: Ações (Observação flutuante + WhatsApp + Ficha) */}
                  <div className="flex flex-wrap lg:justify-end items-center gap-2 lg:gap-1.5">
                    {b.observacao?.trim() && (
                      <div
                        data-obs-popover="true"
                        className="relative group/obs"
                        onMouseLeave={() =>
                          setDismissedObsId((prev) =>
                            prev === b.id ? null : prev
                          )
                        }
                      >
                        <button
                          type="button"
                          onClick={(e) => {
                            if (openObsId === b.id) {
                              setOpenObsId(null);
                              setDismissedObsId(b.id);
                              e.currentTarget.blur();
                            } else {
                              setDismissedObsId((prev) =>
                                prev === b.id ? null : prev
                              );
                              setOpenObsId(b.id);
                            }
                          }}
                          aria-expanded={openObsId === b.id}
                          aria-label={`Ver observação de ${b.nome_responsavel}`}
                          className="inline-flex h-11 w-11 lg:h-8 lg:w-8 items-center justify-center rounded-xl border border-amber-500/40 bg-[var(--color-warning-soft)] text-[var(--raw-marrom)] dark:text-[var(--raw-amarelo)] hover:brightness-95 transition cursor-pointer"
                        >
                          <StickyNote className="h-4 w-4 lg:h-3.5 lg:w-3.5" />
                        </button>
                        <div
                          role="dialog"
                          aria-label={`Observação de ${b.nome_responsavel}`}
                          className={`absolute left-0 lg:left-auto lg:right-0 bottom-full mb-2 w-64 max-w-[calc(100vw-3rem)] rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-3 text-xs text-[var(--text-primary)] shadow-2xl card-contrast z-50 leading-relaxed ${
                            openObsId === b.id
                              ? "block"
                              : dismissedObsId === b.id
                                ? "hidden"
                                : "hidden lg:group-hover/obs:block"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <p className="font-bold text-[10px] uppercase tracking-wider text-[var(--color-primary)]">
                              Observação
                            </p>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setOpenObsId(null);
                                setDismissedObsId(b.id);
                              }}
                              aria-label="Fechar observação"
                              className="inline-flex h-8 w-8 lg:h-6 lg:w-6 items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] transition cursor-pointer"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <p className="whitespace-pre-line">{b.observacao}</p>
                        </div>
                      </div>
                    )}

                    {podeReservar ? (
                      <Button
                        variant="pine"
                        size="sm"
                        disabled={loadingId === b.id}
                        onClick={() => handleReservarWhatsApp(b)}
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        {loadingId === b.id ? "..." : "Chamar"}
                      </Button>
                    ) : temZapValido ? (
                      <a
                        href={buildWhatsAppUrl(
                          b.contato!,
                          buildBeneficiarioWhatsAppMessage(
                            b.nome_responsavel,
                            b.status_contato
                          )
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={
                          isAwaitingWhatsAppConfirmation(b.status_contato)
                            ? "Enviar aviso de prazo até as 20h no WhatsApp"
                            : `Abrir conversa no WhatsApp com ${b.nome_responsavel}`
                        }
                        aria-label={
                          isAwaitingWhatsAppConfirmation(b.status_contato)
                            ? `Enviar aviso de prazo até as 20h no WhatsApp para ${b.nome_responsavel}`
                            : `Abrir conversa no WhatsApp com ${b.nome_responsavel}`
                        }
                        className={buttonClasses("secondary", "sm")}
                      >
                        <ExternalLink className="h-3.5 w-3.5 text-[var(--color-success)]" />
                        Zap
                      </a>
                    ) : b.status_contato !== "contato_presencial" ? (
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={loadingId === b.id}
                        onClick={() => handleUpdateStatus(b.id, "contato_presencial")}
                        title="Registrar contato presencial"
                      >
                        <UserCheck className="h-3.5 w-3.5" />
                        Presencial
                      </Button>
                    ) : null}

                    {(b.status_contato === "mensagem_enviada" ||
                      b.status_contato === "contato_presencial") && (
                        <Button
                          variant="pine"
                          size="sm"
                          disabled={loadingId === b.id}
                          onClick={() => handleUpdateStatus(b.id, "confirmado")}
                          title="Confirmar que a família respondeu e vai buscar no horário"
                          aria-label={`Confirmar presença de ${b.nome_responsavel}`}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Confirmar
                        </Button>
                      )}

                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setSelectedId(b.id)}
                      aria-label={`Editar ficha de ${b.nome_responsavel}`}
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Ficha
                    </Button>

                    {isAdmin && (
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => setDeletingFamily(b)}
                        aria-label={`Excluir família ${b.nome_responsavel}`}
                        title="Excluir cadastro da família"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Paginação */}
        {totalPages > 1 && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-b-2xl border-t border-[var(--border-default)] bg-[var(--bg-secondary)]/50 px-4 sm:px-5 py-3 text-xs">
            <span className="font-semibold text-[var(--text-secondary)] tabular-nums">
              Página {safePage} de {totalPages}
            </span>
            <div className="grid grid-cols-2 sm:flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="h-4 w-4" />
                Anterior
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Próxima
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </section>

      {/* Modal Ficha Unificada da Família */}
      <FamiliaFichaModal
        family={selected}
        edicaoId={edicaoId}
        userId={userId}
        isAdmin={isAdmin}
        saldo={saldoAtual}
        open={Boolean(selected)}
        onClose={() => setSelectedId(null)}
        onFamilySynced={(updated) =>
          setFreshMap((prev) => ({ ...prev, [updated.id]: updated }))
        }
        onSaldoSynced={(nextSaldo) => setFreshSaldo(nextSaldo)}
        onFamilyDeleted={(id, nome) => {
          setFreshMap((prev) => ({ ...prev, [id]: null }));
          setFeedback({
            type: "ok",
            msg: `Cadastro da família "${nome}" removido permanentemente.`,
          });
        }}
      />

      {/* Modal Confirmação de Exclusão de Família (Admin) */}
      <Modal
        open={Boolean(deletingFamily)}
        onOpenChange={(open) => {
          if (!open && !deletingLoading) setDeletingFamily(null);
        }}
        title="Excluir Família"
        description={deletingFamily?.nome_responsavel}
        accent="crimson"
      >
        {deletingFamily && (
          <div className="space-y-4 text-sm">
            {deletingFamily.senhas.some((s) => s.status !== "cancelada") ? (
              <Alert variant="error" title="Exclusão bloqueada">
                Esta família possui senha ativa ou entregue vinculada. Cancele as
                senhas em Entrega de cestas antes de remover o cadastro para preservar
                o controle de estoque.
              </Alert>
            ) : (
              <Alert variant="warning" title="Ação irreversível">
                Confirma a exclusão definitiva de{" "}
                <strong>{deletingFamily.nome_responsavel}</strong>
                {deletingFamily.criancas.length > 0
                  ? ` e de ${deletingFamily.criancas.length} criança(s) vinculada(s)`
                  : ""}
                ? Registros cancelados ou de lista de espera desta família também serão
                removidos.
              </Alert>
            )}

            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <Button
                variant="secondary"
                disabled={deletingLoading}
                onClick={() => setDeletingFamily(null)}
              >
                Cancelar
              </Button>
              {!deletingFamily.senhas.some((s) => s.status !== "cancelada") && (
                <Button
                  variant="danger"
                  disabled={deletingLoading}
                  onClick={handleConfirmDeleteFamily}
                >
                  <Trash2 className="h-4 w-4" />
                  {deletingLoading ? "Excluindo..." : "Confirmar Exclusão"}
                </Button>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Modal Pós-Reserva WhatsApp */}
      <Modal
        open={Boolean(reservaModal)}
        onOpenChange={(open) => {
          if (!open) setReservaModal(null);
        }}
        title={reservaModal?.nome ?? "Contato reservado"}
        description={
          reservaModal ? `WhatsApp: ${formatarTelefoneBR(reservaModal.contato)}` : undefined
        }
        accent="pine"
      >
        {reservaModal && (
          <div className="space-y-4">
            <Badge tone="success">Família reservada com sucesso</Badge>
            <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] p-4 text-sm text-[var(--text-primary)] whitespace-pre-wrap leading-relaxed">
              {reservaModal.mensagem}
            </div>
            <a
              href={reservaModal.waUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setReservaModal(null)}
              className={buttonClasses("pine", "lg", "w-full")}
            >
              <ExternalLink className="h-4 w-4" />
              Abrir Conversa no WhatsApp Agora
            </a>
          </div>
        )}
      </Modal>

      {/* Modal Novo Cadastro Admin */}
      <Modal
        open={showNewFamily}
        onOpenChange={setShowNewFamily}
        title="Cadastrar Família Avulsa"
        accent="pine"
      >
        <form onSubmit={handleCreateFamily} className="space-y-3.5">
          <div>
            <FieldLabel htmlFor="new-fam-name">Nome completo do responsável</FieldLabel>
            <input
              id="new-fam-name"
              type="text"
              required
              value={newFamName}
              onChange={(e) => setNewFamName(e.target.value)}
              className={swissInputClass}
            />
          </div>
          <div>
            <FieldLabel htmlFor="new-fam-conjuge">
              Cônjuge autorizado (opcional)
            </FieldLabel>
            <input
              id="new-fam-conjuge"
              type="text"
              value={newFamConjuge}
              onChange={(e) => setNewFamConjuge(e.target.value)}
              className={swissInputClass}
            />
          </div>
          <div>
            <FieldLabel htmlFor="new-fam-tel">WhatsApp (ex.: 98985135883)</FieldLabel>
            <input
              id="new-fam-tel"
              type="text"
              value={newFamTel}
              onChange={(e) => setNewFamTel(e.target.value)}
              className={swissInputClass}
            />
          </div>
          <div>
            <FieldLabel htmlFor="new-fam-regiao">Região</FieldLabel>
            <select
              id="new-fam-regiao"
              value={newFamRegiao}
              onChange={(e) => setNewFamRegiao(e.target.value)}
              className={swissSelectClass}
            >
              {REGIOES_CANONICAS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
          <div>
            <FieldLabel htmlFor="new-fam-end">Endereço</FieldLabel>
            <input
              id="new-fam-end"
              type="text"
              value={newFamEnd}
              onChange={(e) => setNewFamEnd(e.target.value)}
              className={swissInputClass}
            />
          </div>
          <Button
            type="submit"
            variant="pine"
            size="lg"
            disabled={creatingFam}
            className="w-full"
          >
            {creatingFam ? "Cadastrando..." : "Cadastrar Família"}
          </Button>
        </form>
      </Modal>

      {showImport && (
        <ImportadorCsvModal
          edicaoId={edicaoId}
          existingNames={existingNames}
          existingPhones={existingPhones}
          onClose={() => setShowImport(false)}
        />
      )}
    </div>
  );
}
