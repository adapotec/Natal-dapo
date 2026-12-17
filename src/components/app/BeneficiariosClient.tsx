"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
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
  UserCheck,
  UserPlus,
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
  buildWhatsAppUrl,
  formatarTelefoneBR,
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

export function BeneficiariosClient({
  edicaoId,
  userId,
  isAdmin,
  beneficiarios,
  saldo,
  initialFilter = "todos",
  initialContato = "todos",
}: {
  edicaoId: string;
  userId: string;
  isAdmin: boolean;
  beneficiarios: BeneficiarioCompleto[];
  saldo: SaldoEstoqueResponse | null;
  initialFilter?: string;
  initialContato?: string;
}) {
  const router = useRouter();
  const supabase = createClient();

  const [busca, setBusca] = useState("");
  const [filtroBeneficio, setFiltroBeneficio] = useState(initialFilter);
  const [filtroContato, setFiltroContato] = useState(initialContato);
  const [filtroRegiao, setFiltroRegiao] = useState("todas");
  const [page, setPage] = useState(1);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [openObsId, setOpenObsId] = useState<string | null>(null);
  const [showImport, setShowImport] = useState(false);
  const [showNewFamily, setShowNewFamily] = useState(false);

  const [loadingId, setLoadingId] = useState<string | null>(null);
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

  const selected = useMemo(
    () => beneficiarios.find((b) => b.id === selectedId) ?? null,
    [beneficiarios, selectedId]
  );

  const existingNames = useMemo(
    () =>
      new Set(
        beneficiarios.map((b) =>
          b.nome_responsavel
            .normalize("NFKD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase()
            .trim()
        )
      ),
    [beneficiarios]
  );

  const existingPhones = useMemo(
    () =>
      new Set(
        beneficiarios.map((b) => b.contato).filter((c): c is string => Boolean(c))
      ),
    [beneficiarios]
  );

  const regioesDisponiveis = useMemo(() => {
    const set = new Set<string>(REGIOES_CANONICAS);
    for (const b of beneficiarios) {
      if (b.regiao?.trim()) set.add(b.regiao.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, "pt-BR"));
  }, [beneficiarios]);

  const indicators = useMemo(() => {
    let favoritos = 0;
    let aguardando = 0;
    let enviadas = 0;
    let confirmadas = 0;
    let comSenha = 0;
    let atencao = 0;

    for (const b of beneficiarios) {
      if (b.favorito) favoritos++;
      if (b.status_contato === "aguardando_contato") aguardando++;
      if (b.status_contato === "mensagem_enviada") enviadas++;
      if (b.status_contato === "confirmado") confirmadas++;
      const hasC = b.senhas.some((s) => s.tipo === "cesta" && s.status !== "cancelada");
      if (hasC) comSenha++;
      const hasEsp = b.lista_espera.some((e) => e.status === "aguardando");
      if (b.pendencias_validacao || hasEsp) atencao++;
    }

    return {
      total: beneficiarios.length,
      favoritos,
      aguardando,
      enviadas,
      confirmadas,
      comSenha,
      atencao,
    };
  }, [beneficiarios]);

  const filtrados = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return beneficiarios.filter((b) => {
      if (filtroContato === "contatadas") {
        if (
          b.status_contato !== "mensagem_enviada" &&
          b.status_contato !== "confirmado" &&
          b.status_contato !== "contato_presencial"
        ) {
          return false;
        }
      } else if (filtroContato !== "todos" && b.status_contato !== filtroContato) {
        return false;
      }

      const activeCesta = b.senhas.some(
        (s) => s.tipo === "cesta" && s.status !== "cancelada"
      );
      const hasEspera = b.lista_espera.some((e) => e.status === "aguardando");

      if (filtroBeneficio === "favoritas" && !b.favorito) return false;
      if (filtroBeneficio === "pendencias" && !b.pendencias_validacao) return false;
      if (filtroBeneficio === "com_senha" && !activeCesta) return false;
      if (filtroBeneficio === "sem_senha" && activeCesta) return false;
      if (filtroBeneficio === "espera" && !hasEspera) return false;
      if (filtroBeneficio === "com_criancas" && b.criancas.length === 0) return false;
      if (filtroBeneficio === "atencao" && !b.pendencias_validacao && !hasEspera) {
        return false;
      }

      if (filtroRegiao === "sem_regiao" && b.regiao) return false;
      if (
        filtroRegiao !== "todas" &&
        filtroRegiao !== "sem_regiao" &&
        b.regiao !== filtroRegiao
      ) {
        return false;
      }

      if (!q) return true;
      return (
        b.nome_responsavel.toLowerCase().includes(q) ||
        (b.nome_conjuge?.toLowerCase().includes(q) ?? false) ||
        (b.endereco?.toLowerCase().includes(q) ?? false) ||
        (b.regiao?.toLowerCase().includes(q) ?? false) ||
        (b.contato?.includes(q) ?? false) ||
        (b.referencia_contato?.toLowerCase().includes(q) ?? false) ||
        (b.codigo_legado?.toLowerCase().includes(q) ?? false) ||
        b.senhas.some((s) => s.numero_senha.toLowerCase().includes(q)) ||
        b.criancas.some((c) => c.nome.toLowerCase().includes(q))
      );
    });
  }, [beneficiarios, busca, filtroContato, filtroBeneficio, filtroRegiao]);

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

  async function handleReservarWhatsApp(b: BeneficiarioCompleto) {
    setFeedback(null);
    setLoadingId(b.id);
    const { data, error } = await supabase.rpc("reservar_chamamento_whatsapp", {
      p_beneficiario_id: b.id,
    });
    setLoadingId(null);

    if (error) {
      setFeedback({ type: "err", msg: traduzirErroRpc(error.message) });
      router.refresh();
      return;
    }

    const res = data as {
      nome_responsavel: string;
      contato: string;
      mensagem_preenchida: string;
    };
    const waUrl = buildWhatsAppUrl(res.contato, res.mensagem_preenchida);

    setReservaModal({
      nome: res.nome_responsavel,
      contato: res.contato,
      mensagem: res.mensagem_preenchida,
      waUrl,
    });
    router.refresh();
  }

  async function handleUpdateStatus(id: string, novoStatus: StatusContato) {
    setFeedback(null);
    setLoadingId(id);

    const patch =
      novoStatus === "aguardando_contato"
        ? {
            status_contato: novoStatus,
            ultimo_contato_em: null,
            ultimo_contato_por: null,
          }
        : {
            status_contato: novoStatus,
            ultimo_contato_em: new Date().toISOString(),
            ultimo_contato_por: userId,
          };

    const { error } = await supabase
      .from("beneficiarios")
      .update(patch)
      .eq("id", id);
    setLoadingId(null);

    if (error) {
      setFeedback({ type: "err", msg: traduzirErroRpc(error.message) });
      return;
    }
    setFeedback({
      type: "ok",
      msg:
        novoStatus === "aguardando_contato"
          ? 'Status revertido para "Aguardando contato".'
          : `Status atualizado para "${STATUS_CONTATO_META[novoStatus].label}".`,
    });
    router.refresh();
  }

  async function handleToggleFavorito(b: BeneficiarioCompleto) {
    setFeedback(null);
    setLoadingId(b.id);
    const nextVal = !b.favorito;
    const { error } = await supabase
      .from("beneficiarios")
      .update({ favorito: nextVal })
      .eq("id", b.id);
    setLoadingId(null);

    if (error) {
      setFeedback({ type: "err", msg: traduzirErroRpc(error.message) });
      return;
    }
    router.refresh();
  }

  async function handleCreateFamily(e: React.FormEvent) {
    e.preventDefault();
    if (!newFamName.trim()) return;
    setCreatingFam(true);
    const tel = sanitizarCampoTelefone(newFamTel);
    const { error } = await supabase.from("beneficiarios").insert({
      edicao_id: edicaoId,
      nome_responsavel: newFamName.trim(),
      nome_conjuge: newFamConjuge.trim() || null,
      contato: tel.contato,
      referencia_contato: tel.referenciaContato,
      regiao: newFamRegiao || null,
      endereco: newFamEnd.trim() || null,
      status_contato: tel.statusSugerido,
      pendencias_validacao: tel.alerta,
    });
    setCreatingFam(false);
    if (error) {
      setFeedback({ type: "err", msg: traduzirErroRpc(error.message) });
      return;
    }
    setShowNewFamily(false);
    setNewFamName("");
    setNewFamConjuge("");
    setNewFamTel("");
    setNewFamEnd("");
    setFeedback({ type: "ok", msg: "Família cadastrada na edição ativa." });
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <TopbarSlot
        subtitle={`Saldo: ${saldo?.cestas.disponivel ?? 0} cestas • ${saldo?.brinquedos_total.disponivel ?? 0} brinquedos`}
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

      {/* Faixa de 7 Indicadores Clicáveis (incluindo Msg. Enviada & Confirmadas) */}
      <section
        aria-label="Indicadores rápidos de famílias e contato"
        className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5"
      >
        <button
          type="button"
          onClick={clearFilters}
          className={`rounded-2xl border p-3.5 text-left transition cursor-pointer card-contrast ${
            !hasActiveFilters
              ? "border-[var(--color-primary)] bg-[var(--color-primary-soft)]"
              : "border-[var(--border-default)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)]"
          }`}
        >
          <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Total
          </p>
          <p className="mt-1 font-display text-2xl font-extrabold text-[var(--text-primary)] tabular-nums">
            {indicators.total}
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            setFiltroBeneficio("favoritas");
            setFiltroContato("todos");
            setPage(1);
          }}
          className={`rounded-2xl border p-3.5 text-left transition cursor-pointer card-contrast ${
            filtroBeneficio === "favoritas"
              ? "border-amber-500 bg-[var(--color-warning-soft)]"
              : "border-[var(--border-default)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)]"
          }`}
        >
          <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] inline-flex items-center gap-1">
            <Star className="h-3 w-3 text-amber-500 fill-amber-500" />
            Favoritas
          </p>
          <p className="mt-1 font-display text-2xl font-extrabold text-[var(--text-primary)] tabular-nums">
            {indicators.favoritos}
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            setFiltroContato("aguardando_contato");
            setFiltroBeneficio("todos");
            setPage(1);
          }}
          className={`rounded-2xl border p-3.5 text-left transition cursor-pointer card-contrast ${
            filtroContato === "aguardando_contato"
              ? "border-[var(--color-primary)] bg-[var(--color-primary-soft)]"
              : "border-[var(--border-default)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)]"
          }`}
        >
          <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Aguardando Zap
          </p>
          <p className="mt-1 font-display text-2xl font-extrabold text-[var(--color-primary)] tabular-nums">
            {indicators.aguardando}
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            setFiltroContato("mensagem_enviada");
            setFiltroBeneficio("todos");
            setPage(1);
          }}
          className={`rounded-2xl border p-3.5 text-left transition cursor-pointer card-contrast ${
            filtroContato === "mensagem_enviada"
              ? "border-[var(--color-primary)] bg-[var(--color-primary-soft)]"
              : "border-[var(--border-default)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)]"
          }`}
        >
          <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Msg. Enviada
          </p>
          <p className="mt-1 font-display text-2xl font-extrabold text-[var(--text-primary)] tabular-nums">
            {indicators.enviadas}
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            setFiltroContato("confirmado");
            setFiltroBeneficio("todos");
            setPage(1);
          }}
          className={`rounded-2xl border p-3.5 text-left transition cursor-pointer card-contrast ${
            filtroContato === "confirmado"
              ? "border-[var(--color-success)] bg-[var(--color-success-soft)]"
              : "border-[var(--border-default)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)]"
          }`}
        >
          <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] inline-flex items-center gap-1">
            <CheckCircle2 className="h-3 w-3 text-[var(--color-success)]" />
            Confirmadas
          </p>
          <p className="mt-1 font-display text-2xl font-extrabold text-[var(--color-success)] tabular-nums">
            {indicators.confirmadas}
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            setFiltroBeneficio("com_senha");
            setFiltroContato("todos");
            setPage(1);
          }}
          className={`rounded-2xl border p-3.5 text-left transition cursor-pointer card-contrast ${
            filtroBeneficio === "com_senha"
              ? "border-[var(--color-success)] bg-[var(--color-success-soft)]"
              : "border-[var(--border-default)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)]"
          }`}
        >
          <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Com Senha C
          </p>
          <p className="mt-1 font-display text-2xl font-extrabold text-[var(--text-primary)] tabular-nums">
            {indicators.comSenha}
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            setFiltroBeneficio("atencao");
            setFiltroContato("todos");
            setPage(1);
          }}
          className={`rounded-2xl border p-3.5 text-left transition cursor-pointer card-contrast ${
            filtroBeneficio === "atencao"
              ? "border-amber-500 bg-[var(--color-warning-soft)]"
              : "border-[var(--border-default)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)]"
          }`}
        >
          <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Revisar / Espera
          </p>
          <p className="mt-1 font-display text-2xl font-extrabold text-[var(--raw-marrom)] dark:text-[var(--raw-amarelo)] tabular-nums">
            {indicators.atencao}
          </p>
        </button>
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
              <option value="com_senha">Com Senha C vinculada</option>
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
              className="inline-flex items-center gap-1.5 font-bold text-[var(--color-primary)] hover:underline cursor-pointer"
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
              const senhaCesta = b.senhas.find(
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
                  className={`grid grid-cols-1 lg:grid-cols-[minmax(0,2.2fr)_minmax(0,1.7fr)_minmax(0,1.3fr)_minmax(0,1.4fr)_minmax(0,1.1fr)_minmax(0,1.8fr)] gap-3 px-4 sm:px-5 py-3.5 items-center hover:bg-[var(--bg-secondary)]/45 transition ${
                    b.favorito ? "bg-amber-500/[0.04]" : ""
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
                        className={`h-4 w-4 transition ${
                          b.favorito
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
                        {b.pendencias_validacao && <Badge tone="warning">Revisar</Badge>}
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
                      className={`min-h-[44px] lg:min-h-[36px] w-full rounded-xl border px-3 lg:px-2.5 py-1.5 lg:py-1 text-sm lg:text-xs font-semibold focus:border-[var(--color-primary)] focus:outline-none cursor-pointer ${
                        b.status_contato === "confirmado"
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
                    {senhaCesta && (
                      <Badge tone="pine">{senhaCesta.numero_senha}</Badge>
                    )}
                    {senhasBrinq.slice(0, 2).map((sb) => (
                      <Badge key={sb.id} tone="crimson">
                        {sb.numero_senha}
                      </Badge>
                    ))}
                    {senhasBrinq.length > 2 && (
                      <Badge tone="neutral">+{senhasBrinq.length - 2}</Badge>
                    )}
                    {esperasAtivas.length > 0 && (
                      <Badge tone="warning">Espera ({esperasAtivas.length})</Badge>
                    )}
                    {!senhaCesta &&
                      senhasBrinq.length === 0 &&
                      esperasAtivas.length === 0 && (
                        <span className="text-xs text-[var(--text-muted)]">Sem senha</span>
                      )}
                  </div>

                  {/* Coluna 6: Ações (Observação flutuante + WhatsApp + Ficha) */}
                  <div className="flex flex-wrap lg:justify-end items-center gap-2 lg:gap-1.5">
                    {b.observacao?.trim() && (
                      <div className="relative group/obs">
                        <button
                          type="button"
                          onClick={() =>
                            setOpenObsId((prev) => (prev === b.id ? null : b.id))
                          }
                          aria-expanded={openObsId === b.id}
                          aria-label={`Ver observação de ${b.nome_responsavel}`}
                          className="inline-flex h-11 w-11 lg:h-8 lg:w-8 items-center justify-center rounded-xl border border-amber-500/40 bg-[var(--color-warning-soft)] text-[var(--raw-marrom)] dark:text-[var(--raw-amarelo)] hover:brightness-95 transition cursor-pointer"
                        >
                          <StickyNote className="h-4 w-4 lg:h-3.5 lg:w-3.5" />
                        </button>
                        <div
                          role="tooltip"
                          className={`absolute left-0 lg:left-auto lg:right-0 bottom-full mb-2 w-64 max-w-[calc(100vw-3rem)] rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-3 text-xs text-[var(--text-primary)] shadow-2xl card-contrast z-50 leading-relaxed whitespace-pre-line ${
                            openObsId === b.id
                              ? "block"
                              : "hidden group-hover/obs:block group-focus-within/obs:block"
                          }`}
                        >
                          <p className="font-bold text-[10px] uppercase tracking-wider text-[var(--color-primary)] mb-1">
                            Observação
                          </p>
                          <p>{b.observacao}</p>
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
                          `Olá, ${b.nome_responsavel.split(" ")[0]}! Contato da equipe Natal Solidário Àdapo.`
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Abrir conversa no WhatsApp com ${b.nome_responsavel}`}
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
        saldo={saldo}
        open={Boolean(selected)}
        onClose={() => setSelectedId(null)}
      />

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
