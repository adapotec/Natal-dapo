"use client";

import { useMemo, useState } from "react";
import {
  Baby,
  CheckCircle2,
  Clock,
  Gift,
  Package,
  Plus,
  Trash2,
  UserCheck,
  XCircle,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  FAIXAS_ETARIAS,
  GENEROS_CRIANCA,
  GENEROS_ESTOQUE,
  GENERO_LABELS,
  REGIOES_CANONICAS,
  STATUS_CONTATO_META,
  STATUS_CONTATO_OPTIONS,
  type FaixaEtaria,
  type GeneroEstoque,
  type SaldoEstoqueResponse,
  type StatusContato,
} from "@/lib/domain/constants";
import {
  calcularFaixaEtaria,
  calcularPendenciasCadastro,
  getToySaldoDisponivel,
  sanitizarCampoTelefone,
  traduzirErroRpc,
} from "@/lib/domain/normalizers";
import type { Tables, TablesUpdate } from "@/types/database.types";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import {
  FieldLabel,
  swissInputClass,
  swissSelectClass,
} from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import {
  ProgressStepper,
  type StepItem,
} from "@/components/ui/ProgressStepper";
import { TicketStub } from "@/components/ui/TicketStub";

export type BeneficiarioCompleto = Tables<"beneficiarios"> & {
  criancas: Tables<"criancas">[];
  senhas: Tables<"senhas">[];
  lista_espera: Tables<"lista_espera">[];
};

function buildFamilySteps(b: BeneficiarioCompleto): StepItem[] {
  const contacted = [
    "mensagem_enviada",
    "confirmado",
    "contato_presencial",
  ].includes(b.status_contato);
  const contactAlert = ["sem_resposta", "numero_invalido"].includes(
    b.status_contato
  );

  const activeTickets = b.senhas.filter((s) => s.status !== "cancelada");
  const hasAnyTicket = activeTickets.length > 0;
  const hasWaitlist = b.lista_espera.some((w) => w.status === "aguardando");
  const delivered = activeTickets.some((s) => s.status === "entregue");

  return [
    { label: "Cadastrada", state: "done" },
    {
      label: b.status_contato === "confirmado" ? "Confirmada" : "Contatada",
      state: contacted || hasAnyTicket ? "done" : contactAlert ? "waitlist" : "pending",
    },
    {
      label: hasWaitlist && !hasAnyTicket ? "Em Espera" : "Senha C/B",
      state: hasAnyTicket ? "done" : hasWaitlist ? "waitlist" : "pending",
    },
    {
      label: "Entregue",
      state: delivered ? "done" : hasWaitlist && hasAnyTicket ? "waitlist" : "pending",
    },
  ];
}

function WaitlistStatusBanner({
  entry,
  itemLabel,
  isAdmin,
  disabled,
  onRemove,
}: {
  entry: Tables<"lista_espera">;
  itemLabel: string;
  isAdmin: boolean;
  disabled: boolean;
  onRemove: () => void;
}) {
  const semPrioridade = entry.prioridade === false;
  return (
    <div className="rounded-xl border border-amber-500/40 bg-[var(--color-warning-soft)] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
      <div className="space-y-0.5 min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge tone="warning">
            <Clock className="h-3 w-3 shrink-0" />
            Na Lista de Espera
          </Badge>
          {semPrioridade && (
            <Badge tone="neutral">Sem prioridade • Sobra</Badge>
          )}
        </div>
        {entry.observacao && (
          <p className="text-[11px] text-[var(--text-secondary)] leading-snug">
            {entry.observacao}
          </p>
        )}
      </div>
      {isAdmin && (
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={disabled}
          onClick={onRemove}
          aria-label={`Remover ${itemLabel} da lista de espera`}
        >
          <XCircle className="h-3.5 w-3.5 text-[var(--color-danger)]" />
          Remover da espera
        </Button>
      )}
    </div>
  );
}

export function FamiliaFichaModal({
  family,
  edicaoId,
  userId,
  isAdmin = false,
  saldo,
  open,
  onClose,
  onFamilySynced,
  onSaldoSynced,
  onFamilyDeleted,
}: {
  family: BeneficiarioCompleto | null;
  edicaoId: string;
  userId: string;
  isAdmin?: boolean;
  saldo: SaldoEstoqueResponse | null;
  open: boolean;
  onClose: () => void;
  onFamilySynced?: (family: BeneficiarioCompleto) => void;
  onSaldoSynced?: (saldo: SaldoEstoqueResponse) => void;
  onFamilyDeleted?: (id: string, nome: string) => void;
}) {
  const supabase = useMemo(() => createClient(), []);

  const [tab, setTab] = useState<"senhas" | "cadastro">("senhas");
  const [cestaInput, setCestaInput] = useState("");
  const [toyInputs, setToyInputs] = useState<Record<string, string>>({});
  const [toyFaixas, setToyFaixas] = useState<Record<string, FaixaEtaria>>({});
  const [toyGeneros, setToyGeneros] = useState<Record<string, GeneroEstoque>>({});
  const [actionLoading, setActionLoading] = useState(false);
  const [confirmDeleteChildId, setConfirmDeleteChildId] = useState<string | null>(null);
  const [confirmDeleteFamily, setConfirmDeleteFamily] = useState(false);
  const [showExtraCesta, setShowExtraCesta] = useState(false);
  const [modalFeedback, setModalFeedback] = useState<{
    type: "ok" | "err";
    msg: string;
  } | null>(null);

  const [novaCriNome, setNovaCriNome] = useState("");
  const [novaCriIdade, setNovaCriIdade] = useState("");
  const [novaCriGen, setNovaCriGen] = useState<"feminino" | "masculino">("feminino");
  const [novaCriNec, setNovaCriNec] = useState("");

  const [formState, setFormState] = useState<{
    id: string;
    nome_responsavel: string;
    nome_conjuge: string;
    contato: string;
    contato_secundario: string;
    referencia_contato: string;
    email: string;
    regiao: string;
    endereco: string;
    status_contato: StatusContato;
    observacao: string;
    favorito: boolean;
  } | null>(null);

  if (!family) return null;

  const activeForm =
    formState && formState.id === family.id
      ? formState
      : {
          id: family.id,
          nome_responsavel: family.nome_responsavel,
          nome_conjuge: family.nome_conjuge ?? "",
          contato: family.contato ?? "",
          contato_secundario: family.contato_secundario ?? "",
          referencia_contato: family.referencia_contato ?? "",
          email: family.email ?? "",
          regiao: family.regiao ?? "",
          endereco: family.endereco ?? "",
          status_contato: (family.status_contato as StatusContato) ?? "aguardando_contato",
          observacao: family.observacao ?? "",
          favorito: Boolean(family.favorito),
        };

  function getBandTotalAvailable(faixa: FaixaEtaria): number {
    if (!saldo) return 0;
    return saldo.brinquedos_matriz
      .filter((m) => m.faixa_etaria === faixa)
      .reduce((acc, m) => acc + m.disponivel, 0);
  }

  async function syncFamilyAndSaldo(refreshSaldo = false) {
    if (!family) return;
    const [famRes, saldoRes] = await Promise.all([
      supabase
        .from("beneficiarios")
        .select("*, criancas(*), senhas(*), lista_espera(*)")
        .eq("id", family.id)
        .single(),
      refreshSaldo
        ? supabase.rpc("get_saldo_estoque", { p_edicao_id: edicaoId })
        : Promise.resolve(null),
    ]);
    if (famRes.data) {
      onFamilySynced?.(famRes.data as unknown as BeneficiarioCompleto);
    }
    if (saldoRes?.data) {
      onSaldoSynced?.(saldoRes.data as unknown as SaldoEstoqueResponse);
    }
  }

  async function handleSaveFamily(e: React.FormEvent) {
    e.preventDefault();
    if (!family) return;
    setActionLoading(true);
    setModalFeedback(null);

    const telInfo = sanitizarCampoTelefone(activeForm.contato);
    const secTel = activeForm.contato_secundario.trim()
      ? sanitizarCampoTelefone(activeForm.contato_secundario).contato
      : null;

    const pendencias = calcularPendenciasCadastro({
      nome_responsavel: activeForm.nome_responsavel,
      endereco: activeForm.endereco,
      contato: telInfo.contato,
      referencia_contato: activeForm.referencia_contato,
      status_contato: activeForm.status_contato,
      criancas: family.criancas,
    });

    const patch: TablesUpdate<"beneficiarios"> = {
      nome_responsavel: activeForm.nome_responsavel.trim(),
      nome_conjuge: activeForm.nome_conjuge.trim() || null,
      contato: telInfo.contato,
      contato_secundario: secTel,
      referencia_contato: activeForm.referencia_contato.trim() || null,
      email: activeForm.email.trim() || null,
      regiao: activeForm.regiao.trim() || null,
      endereco: activeForm.endereco.trim() || null,
      status_contato: activeForm.status_contato,
      observacao: activeForm.observacao.trim() || null,
      favorito: activeForm.favorito,
      pendencias_validacao: pendencias.length ? pendencias.join("; ") : null,
    };

    if (activeForm.status_contato === "aguardando_contato") {
      patch.ultimo_contato_em = null;
      patch.ultimo_contato_por = null;
    } else if (activeForm.status_contato !== family.status_contato) {
      patch.ultimo_contato_em = new Date().toISOString();
      patch.ultimo_contato_por = userId;
    }

    const { data, error } = await supabase
      .from("beneficiarios")
      .update(patch)
      .eq("id", family.id)
      .select("*, criancas(*), senhas(*), lista_espera(*)")
      .single();

    setActionLoading(false);
    if (error) {
      setModalFeedback({ type: "err", msg: traduzirErroRpc(error.message) });
      return;
    }
    if (data) {
      onFamilySynced?.(data as unknown as BeneficiarioCompleto);
    }
    setModalFeedback({ type: "ok", msg: "Ficha da família atualizada!" });
  }

  async function handleConfirmPresenca() {
    if (!family) return;
    setActionLoading(true);
    setModalFeedback(null);

    const { data, error } = await supabase
      .from("beneficiarios")
      .update({
        status_contato: "confirmado",
        ultimo_contato_em: new Date().toISOString(),
        ultimo_contato_por: userId,
      })
      .eq("id", family.id)
      .select("*, criancas(*), senhas(*), lista_espera(*)")
      .single();

    setActionLoading(false);
    if (error) {
      setModalFeedback({ type: "err", msg: traduzirErroRpc(error.message) });
      return;
    }
    if (data) {
      onFamilySynced?.(data as unknown as BeneficiarioCompleto);
    }
    setFormState({ ...activeForm, status_contato: "confirmado" });
    setModalFeedback({
      type: "ok",
      msg: "Presença confirmada! Família sinalizada para retirada no horário combinado.",
    });
  }

  async function handleUpdateChild(
    childId: string,
    nome: string,
    idadeStr: string,
    genero: string,
    necessidade: string
  ) {
    if (!nome.trim()) {
      setModalFeedback({ type: "err", msg: "O nome da criança é obrigatório." });
      return;
    }
    setActionLoading(true);
    setModalFeedback(null);
    const idade = idadeStr.trim() === "" ? null : Number(idadeStr);
    const faixa = calcularFaixaEtaria(idade);

    const { error } = await supabase
      .from("criancas")
      .update({
        nome: nome.trim(),
        idade: idade !== null && !Number.isNaN(idade) ? idade : null,
        faixa_etaria: faixa,
        genero: genero === "feminino" || genero === "masculino" ? genero : null,
        necessidade_especial: necessidade.trim() || null,
      })
      .eq("id", childId);

    if (error) {
      setActionLoading(false);
      setModalFeedback({ type: "err", msg: traduzirErroRpc(error.message) });
      return;
    }
    await syncFamilyAndSaldo(false);
    setActionLoading(false);
    setModalFeedback({ type: "ok", msg: "Dados da criança atualizados!" });
  }

  async function handleDeleteChild(childId: string, childName: string) {
    setActionLoading(true);
    setModalFeedback(null);
    const { error } = await supabase.rpc("excluir_crianca", {
      p_crianca_id: childId,
    });
    setConfirmDeleteChildId(null);

    if (error) {
      setActionLoading(false);
      setModalFeedback({ type: "err", msg: traduzirErroRpc(error.message) });
      return;
    }
    await syncFamilyAndSaldo(false);
    setActionLoading(false);
    setModalFeedback({
      type: "ok",
      msg: `Cadastro de "${childName}" removido da família.`,
    });
  }

  async function handleDeleteFamily() {
    if (!family) return;
    setActionLoading(true);
    setModalFeedback(null);
    const { error } = await supabase.rpc("excluir_beneficiario", {
      p_beneficiario_id: family.id,
    });
    setActionLoading(false);
    setConfirmDeleteFamily(false);

    if (error) {
      setModalFeedback({ type: "err", msg: traduzirErroRpc(error.message) });
      return;
    }
    const removedId = family.id;
    const removedName = family.nome_responsavel;
    onClose();
    onFamilyDeleted?.(removedId, removedName);
  }

  async function handleAddChild(e: React.FormEvent) {
    e.preventDefault();
    if (!family || !novaCriNome.trim()) return;
    setActionLoading(true);
    setModalFeedback(null);
    const idade = novaCriIdade.trim() === "" ? null : Number(novaCriIdade);
    const faixa = calcularFaixaEtaria(idade);

    const { error } = await supabase.from("criancas").insert({
      beneficiario_id: family.id,
      nome: novaCriNome.trim(),
      idade: idade !== null && !Number.isNaN(idade) ? idade : null,
      faixa_etaria: faixa,
      genero: novaCriGen,
      necessidade_especial: novaCriNec.trim() || null,
    });

    if (error) {
      setActionLoading(false);
      setModalFeedback({ type: "err", msg: traduzirErroRpc(error.message) });
      return;
    }
    setNovaCriNome("");
    setNovaCriIdade("");
    setNovaCriNec("");
    await syncFamilyAndSaldo(false);
    setActionLoading(false);
    setModalFeedback({ type: "ok", msg: "Criança adicionada à família!" });
  }

  async function handleVincularCesta(permitirExtra = false) {
    if (!family || !isAdmin || !cestaInput.trim()) return;
    setActionLoading(true);
    setModalFeedback(null);
    const { error } = await supabase.rpc("vincular_senha_cesta", {
      p_edicao_id: edicaoId,
      p_beneficiario_id: family.id,
      p_numero_senha: cestaInput,
      p_permitir_cesta_extra: permitirExtra,
    });

    if (error) {
      setActionLoading(false);
      setModalFeedback({ type: "err", msg: traduzirErroRpc(error.message) });
      return;
    }
    setCestaInput("");
    setShowExtraCesta(false);
    await syncFamilyAndSaldo(true);
    setActionLoading(false);
    setModalFeedback({
      type: "ok",
      msg: permitirExtra
        ? "Senha de cesta extra vinculada à família!"
        : "Senha de cesta vinculada com sucesso!",
    });
  }

  async function handleVincularBrinquedo(
    criancaId: string,
    targetFaixa: FaixaEtaria,
    targetGenero: GeneroEstoque
  ) {
    if (!family || !isAdmin) return;
    const rawNum = toyInputs[criancaId] ?? "";
    if (!rawNum.trim()) return;
    setActionLoading(true);
    setModalFeedback(null);

    const { error } = await supabase.rpc("vincular_senha_brinquedo", {
      p_edicao_id: edicaoId,
      p_beneficiario_id: family.id,
      p_crianca_id: criancaId,
      p_numero_senha: rawNum,
      p_faixa_etaria_estoque: targetFaixa,
      p_genero_estoque: targetGenero,
    });

    if (error) {
      setActionLoading(false);
      setModalFeedback({ type: "err", msg: traduzirErroRpc(error.message) });
      return;
    }
    setToyInputs((prev) => ({ ...prev, [criancaId]: "" }));
    setToyFaixas((prev) => {
      const next = { ...prev };
      delete next[criancaId];
      return next;
    });
    setToyGeneros((prev) => {
      const next = { ...prev };
      delete next[criancaId];
      return next;
    });
    await syncFamilyAndSaldo(true);
    setActionLoading(false);
    setModalFeedback({
      type: "ok",
      msg: `Senha de brinquedo vinculada (${targetFaixa} • ${GENERO_LABELS[targetGenero]})!`,
    });
  }

  async function handleWaitlistCesta(prioridade: boolean) {
    if (!family) return;
    setActionLoading(true);
    setModalFeedback(null);
    const { error } = await supabase.from("lista_espera").insert({
      edicao_id: edicaoId,
      beneficiario_id: family.id,
      crianca_id: null,
      tipo: "cesta",
      status: "aguardando",
      prioridade,
      observacao: prioridade
        ? "Aguardando disponibilidade de cesta (estoque zerado)"
        : "Sem prioridade — incluída mesmo com cestas disponíveis (aguardando sobra)",
      created_by: userId,
    });

    if (error) {
      setActionLoading(false);
      setModalFeedback({ type: "err", msg: traduzirErroRpc(error.message) });
      return;
    }
    await syncFamilyAndSaldo(false);
    setActionLoading(false);
    setModalFeedback({
      type: "ok",
      msg: prioridade
        ? "Família incluída na Lista de Espera (Cesta)."
        : "Família incluída na Lista de Espera de Cesta (sem prioridade — aguarda sobra).",
    });
  }

  async function handleWaitlistBrinquedo(
    c: Tables<"criancas">,
    prioridade: boolean
  ) {
    if (!family) return;
    if (!c.faixa_etaria || !c.genero) {
      setModalFeedback({
        type: "err",
        msg: "Salve idade e gênero da criança antes de incluí-la na Lista de Espera.",
      });
      return;
    }
    setActionLoading(true);
    setModalFeedback(null);
    const hasCesta = family.senhas.some(
      (s) => s.tipo === "cesta" && s.status !== "cancelada"
    );

    const observacao = prioridade
      ? hasCesta
        ? "Família retirou cesta; aguarda apenas brinquedo"
        : "Aguardando disponibilidade de brinquedo"
      : hasCesta
        ? "Sem prioridade — família retirou cesta; criança incluída para sobra de brinquedo"
        : "Sem prioridade — incluída mesmo com brinquedos disponíveis (aguardando sobra)";

    const { error } = await supabase.from("lista_espera").insert({
      edicao_id: edicaoId,
      beneficiario_id: family.id,
      crianca_id: c.id,
      tipo: "brinquedo",
      faixa_etaria_esperada: c.faixa_etaria,
      genero_esperado: c.genero,
      status: "aguardando",
      prioridade,
      observacao,
      created_by: userId,
    });

    if (error) {
      setActionLoading(false);
      setModalFeedback({ type: "err", msg: traduzirErroRpc(error.message) });
      return;
    }
    await syncFamilyAndSaldo(false);
    setActionLoading(false);
    setModalFeedback({
      type: "ok",
      msg: prioridade
        ? `${c.nome} incluído(a) na Lista de Espera (Brinquedo ${c.faixa_etaria}).`
        : `${c.nome} incluído(a) na Lista de Espera (Brinquedo ${c.faixa_etaria}, sem prioridade — aguarda sobra).`,
    });
  }

  async function handleRemoveWaitlist(waitlistId: string, itemLabel: string) {
    if (!isAdmin) return;
    setActionLoading(true);
    setModalFeedback(null);
    const { error } = await supabase
      .from("lista_espera")
      .update({ status: "cancelada" })
      .eq("id", waitlistId);

    if (error) {
      setActionLoading(false);
      setModalFeedback({ type: "err", msg: traduzirErroRpc(error.message) });
      return;
    }
    await syncFamilyAndSaldo(false);
    setActionLoading(false);
    setModalFeedback({
      type: "ok",
      msg: `${itemLabel} removido(a) da Lista de Espera.`,
    });
  }

  const senhasCesta = family.senhas.filter(
    (s) => s.tipo === "cesta" && s.status !== "cancelada"
  );
  const ec = family.lista_espera.find(
    (e) => e.tipo === "cesta" && e.status === "aguardando"
  );

  return (
    <Modal
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          setModalFeedback(null);
          setConfirmDeleteChildId(null);
          setConfirmDeleteFamily(false);
          setShowExtraCesta(false);
          setToyFaixas({});
          setToyGeneros({});
          setFormState(null);
          onClose();
        }
      }}
      title={family.nome_responsavel}
      description={
        family.pendencias_validacao
          ? `Pendências cadastrais: ${family.pendencias_validacao}`
          : `${family.regiao ?? "Sem região"} • ${family.criancas.length} criança(s)`
      }
      maxWidthClass="max-w-3xl"
    >
      <div className="space-y-5">
        <ProgressStepper steps={buildFamilySteps(family)} />

        {(family.status_contato === "mensagem_enviada" ||
          family.status_contato === "contato_presencial") && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] px-4 py-3 text-xs">
            <span className="font-medium text-[var(--text-secondary)]">
              A família já respondeu confirmando que vai buscar no horário combinado?
            </span>
            <Button
              type="button"
              variant="pine"
              size="sm"
              disabled={actionLoading}
              onClick={handleConfirmPresenca}
              className="shrink-0"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Confirmar presença
            </Button>
          </div>
        )}

        {family.status_contato === "confirmado" && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--color-success)]/35 bg-[var(--color-success-soft)] px-4 py-2.5 text-xs font-semibold text-[var(--color-success)]">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              Presença confirmada para retirada no horário combinado
            </span>
          </div>
        )}

        {/* Navegação interna limpa no Modal */}
        <div
          role="tablist"
          aria-label="Seções da ficha familiar"
          className="grid grid-cols-2 sm:inline-flex w-full sm:w-auto rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] p-1 text-xs font-bold"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === "senhas"}
            onClick={() => setTab("senhas")}
            className={`min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 rounded-xl px-2.5 sm:px-3.5 py-2 text-center transition cursor-pointer ${
              tab === "senhas"
                ? "bg-[var(--bg-elevated)] text-[var(--color-primary)] shadow-2xs"
                : "text-[var(--text-secondary)]"
            }`}
          >
            <Gift className="h-3.5 w-3.5 shrink-0" />
            <span>Senhas &amp; Crianças ({family.criancas.length})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "cadastro"}
            onClick={() => setTab("cadastro")}
            className={`min-h-[44px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 rounded-xl px-2.5 sm:px-3.5 py-2 text-center transition cursor-pointer ${
              tab === "cadastro"
                ? "bg-[var(--bg-elevated)] text-[var(--color-primary)] shadow-2xs"
                : "text-[var(--text-secondary)]"
            }`}
          >
            <UserCheck className="h-3.5 w-3.5 shrink-0" />
            <span>Ficha &amp; Status</span>
          </button>
        </div>

        {modalFeedback && (
          <Alert variant={modalFeedback.type === "ok" ? "success" : "error"}>
            {modalFeedback.msg}
          </Alert>
        )}

        {tab === "senhas" ? (
          <div className="space-y-5">
            {/* 1. Senha(s) de Cesta */}
            <section className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-secondary)] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-bold text-sm text-[var(--text-primary)] flex items-center gap-2">
                  <Package className="h-4 w-4 text-[var(--color-success)]" />
                  Senha(s) de Cesta Básica (Saldo livre: {saldo?.cestas.disponivel ?? 0})
                </h3>

                {isAdmin &&
                  senhasCesta.length > 0 &&
                  (saldo?.cestas.disponivel ?? 0) > 0 &&
                  !showExtraCesta && (
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setCestaInput("");
                        setShowExtraCesta(true);
                      }}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Adicionar cesta extra
                    </Button>
                  )}
              </div>

              {senhasCesta.length > 0 ? (
                <div className="space-y-2.5">
                  {senhasCesta.map((sc, idx) => (
                    <TicketStub
                      key={sc.id}
                      tipo="cesta"
                      numero={sc.numero_senha}
                      status={sc.status as "senha_entregue" | "entregue" | "cancelada"}
                      subtitle={
                        senhasCesta.length > 1
                          ? `Cesta Básica #${idx + 1}`
                          : "Cesta Básica da Família"
                      }
                      compact
                    />
                  ))}

                  {isAdmin && showExtraCesta && (
                    <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)] p-3.5 space-y-2.5">
                      <p className="text-xs font-semibold text-[var(--text-secondary)]">
                        Caso específico: vincular cesta adicional para esta família.
                      </p>
                      <div className="flex flex-col sm:flex-row gap-2 items-end">
                        <div className="flex-1 w-full">
                          <FieldLabel htmlFor="modal-cesta-extra-num">
                            Nº da cesta extra (C12 ou 12)
                          </FieldLabel>
                          <input
                            id="modal-cesta-extra-num"
                            type="text"
                            value={cestaInput}
                            onChange={(e) => setCestaInput(e.target.value)}
                            placeholder="Ex.: C12 ou 12"
                            className={swissInputClass}
                          />
                        </div>
                        <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
                          <Button
                            type="button"
                            variant="secondary"
                            size="md"
                            disabled={actionLoading}
                            onClick={() => {
                              setShowExtraCesta(false);
                              setCestaInput("");
                            }}
                          >
                            Cancelar
                          </Button>
                          <Button
                            type="button"
                            variant="pine"
                            size="md"
                            disabled={actionLoading}
                            onClick={() => handleVincularCesta(true)}
                            className="flex-1 sm:flex-initial"
                          >
                            Vincular Extra
                          </Button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  {ec && (
                    <WaitlistStatusBanner
                      entry={ec}
                      itemLabel="Cesta básica"
                      isAdmin={isAdmin}
                      disabled={actionLoading}
                      onRemove={() => handleRemoveWaitlist(ec.id, "Cesta básica")}
                    />
                  )}

                  {(saldo?.cestas.disponivel ?? 0) > 0 ? (
                    <div className="space-y-2.5">
                      {isAdmin ? (
                        <div className="flex flex-col sm:flex-row gap-2 items-end">
                          <div className="flex-1 w-full">
                            <FieldLabel htmlFor="modal-cesta-num">
                              {ec
                                ? "Ou liberar e vincular senha de cesta (C10 ou 10)"
                                : "Número da cesta (C10 ou 10)"}
                            </FieldLabel>
                            <input
                              id="modal-cesta-num"
                              type="text"
                              value={cestaInput}
                              onChange={(e) => setCestaInput(e.target.value)}
                              placeholder="Ex.: C10 ou 10"
                              className={swissInputClass}
                            />
                          </div>
                          <Button
                            variant="pine"
                            size="md"
                            disabled={actionLoading}
                            onClick={() => handleVincularCesta(false)}
                            className="shrink-0 w-full sm:w-auto"
                          >
                            Vincular C
                          </Button>
                        </div>
                      ) : (
                        <p className="text-xs text-[var(--text-secondary)]">
                          Vinculação de senha de cesta [C] exclusiva para Administradores.
                        </p>
                      )}

                      {!ec && (
                        <div className="pt-2 border-t border-[var(--border-default)] flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[11px] text-[var(--text-secondary)]">
                            Família não prioritária? Inclua na espera mesmo com cestas livres.
                          </span>
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            disabled={actionLoading}
                            onClick={() => handleWaitlistCesta(false)}
                          >
                            <Clock className="h-3.5 w-3.5" />
                            Colocar na Espera (Sem prioridade)
                          </Button>
                        </div>
                      )}
                    </div>
                  ) : !ec ? (
                    <Button
                      variant="ink"
                      size="sm"
                      disabled={actionLoading}
                      onClick={() => handleWaitlistCesta(true)}
                    >
                      Estoque zerado — Incluir na Lista de Espera (Cesta)
                    </Button>
                  ) : null}
                </div>
              )}
            </section>

            {/* 2. Crianças & Brinquedos */}
            <section className="space-y-3">
              <h3 className="font-bold text-sm text-[var(--text-primary)] flex items-center gap-2">
                <Gift className="h-4 w-4 text-[var(--color-primary)]" />
                Crianças e Senhas de Brinquedo
              </h3>

              {family.criancas.map((c) => {
                const sb = family.senhas.find(
                  (s) => s.crianca_id === c.id && s.status !== "cancelada"
                );
                const eb = family.lista_espera.find(
                  (e) =>
                    e.crianca_id === c.id &&
                    e.tipo === "brinquedo" &&
                    e.status === "aguardando"
                );
                const dispCat = getToySaldoDisponivel(saldo, c.faixa_etaria, c.genero);
                const targetFaixa: FaixaEtaria =
                  toyFaixas[c.id] ?? (c.faixa_etaria as FaixaEtaria) ?? "0-5";
                const targetGenero: GeneroEstoque =
                  toyGeneros[c.id] ?? (c.genero as GeneroEstoque) ?? "unissex";
                const dispTarget = getToySaldoDisponivel(
                  saldo,
                  targetFaixa,
                  targetGenero
                );
                const totalBrinquedosDisponiveis =
                  saldo?.brinquedos_total.disponivel ?? 0;
                const isCustomToyCategory =
                  Boolean(c.faixa_etaria && c.genero) &&
                  (targetFaixa !== c.faixa_etaria || targetGenero !== c.genero);

                return (
                  <div
                    key={c.id}
                    className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-bold text-sm text-[var(--text-primary)]">
                          {c.nome}
                        </p>
                        {c.necessidade_especial && (
                          <Badge tone="crimson">Prioridade</Badge>
                        )}
                      </div>
                      {sb ? (
                        <TicketStub
                          tipo="brinquedo"
                          numero={sb.numero_senha}
                          status={
                            sb.status as "senha_entregue" | "entregue" | "cancelada"
                          }
                          meta={`${sb.faixa_etaria_estoque ?? ""} • ${
                            sb.genero_estoque ?? ""
                          }`}
                          compact
                        />
                      ) : eb ? (
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge tone="warning">
                            {eb.prioridade === false
                              ? "Espera (Sem prioridade)"
                              : "Lista de Espera"}{" "}
                            • {eb.faixa_etaria_esperada} • {eb.genero_esperado}
                          </Badge>
                          {dispCat > 0 && (
                            <span className="text-xs text-[var(--text-secondary)]">
                              Saldo: <strong className="text-[var(--text-primary)]">{dispCat}</strong>
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-xs text-[var(--text-secondary)]">
                          Saldo na categoria:{" "}
                          <strong className="text-[var(--text-primary)]">{dispCat}</strong>
                        </span>
                      )}
                    </div>

                    <ChildQuickEditor
                      child={c}
                      disabled={actionLoading}
                      onSave={(nome, idadeStr, gen, nec) =>
                        handleUpdateChild(c.id, nome, idadeStr, gen, nec)
                      }
                    />

                    {isAdmin && (
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border-default)] text-xs">
                        {sb ? (
                          <span className="text-[11px] text-[var(--text-muted)]">
                            Para apagar esta criança, cancele antes a senha {sb.numero_senha}.
                          </span>
                        ) : confirmDeleteChildId === c.id ? (
                          <div className="flex flex-wrap items-center justify-between gap-2 w-full rounded-xl bg-[var(--color-danger-soft)] px-3 py-2">
                            <span className="font-semibold text-[var(--color-danger)]">
                              Confirmar exclusão de {c.nome}?
                            </span>
                            <div className="flex items-center gap-2">
                              <Button
                                type="button"
                                variant="secondary"
                                size="sm"
                                disabled={actionLoading}
                                onClick={() => setConfirmDeleteChildId(null)}
                              >
                                Cancelar
                              </Button>
                              <Button
                                type="button"
                                variant="danger"
                                size="sm"
                                disabled={actionLoading}
                                onClick={() => handleDeleteChild(c.id, c.nome)}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                Apagar criança
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={actionLoading}
                            onClick={() => setConfirmDeleteChildId(c.id)}
                            className="inline-flex min-h-[44px] sm:min-h-[36px] items-center gap-1.5 text-xs font-semibold text-[var(--color-danger)] hover:underline cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Apagar cadastro desta criança
                          </button>
                        )}
                      </div>
                    )}

                    {!sb && (
                      <div className="pt-2.5 border-t border-[var(--border-default)] space-y-2.5">
                        {eb && (
                          <WaitlistStatusBanner
                            entry={eb}
                            itemLabel={`Brinquedo de ${c.nome}`}
                            isAdmin={isAdmin}
                            disabled={actionLoading}
                            onRemove={() =>
                              handleRemoveWaitlist(eb.id, `Brinquedo (${c.nome})`)
                            }
                          />
                        )}

                        {!c.faixa_etaria || !c.genero ? (
                          !eb && (
                            <p className="text-xs text-[var(--raw-marrom)] dark:text-[var(--raw-amarelo)] font-semibold">
                              Salve idade (0–17) e gênero acima para liberar senha ou lista
                              de espera.
                            </p>
                          )
                        ) : (
                          <div className="space-y-3">
                            {totalBrinquedosDisponiveis > 0 && (
                              <div className="space-y-2.5">
                                {isAdmin ? (
                                  <>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                      <div>
                                        <FieldLabel htmlFor={`toy-band-${c.id}`}>
                                          Faixa do brinquedo
                                        </FieldLabel>
                                        <select
                                          id={`toy-band-${c.id}`}
                                          value={targetFaixa}
                                          onChange={(e) =>
                                            setToyFaixas((prev) => ({
                                              ...prev,
                                              [c.id]: e.target.value as FaixaEtaria,
                                            }))
                                          }
                                          className={swissSelectClass}
                                        >
                                          {FAIXAS_ETARIAS.map((f) => {
                                            const bandTotal = getBandTotalAvailable(f);
                                            const isChildBand = f === c.faixa_etaria;
                                            return (
                                              <option key={f} value={f}>
                                                {f} anos
                                                {isChildBand ? " (faixa da criança)" : ""} •{" "}
                                                {bandTotal} livre(s)
                                              </option>
                                            );
                                          })}
                                        </select>
                                      </div>

                                      <div>
                                        <FieldLabel htmlFor={`toy-gen-${c.id}`}>
                                          Categoria / gênero do estoque
                                        </FieldLabel>
                                        <select
                                          id={`toy-gen-${c.id}`}
                                          value={targetGenero}
                                          onChange={(e) =>
                                            setToyGeneros((prev) => ({
                                              ...prev,
                                              [c.id]: e.target.value as GeneroEstoque,
                                            }))
                                          }
                                          className={swissSelectClass}
                                        >
                                          {GENEROS_ESTOQUE.map((g) => {
                                            const gSaldo = getToySaldoDisponivel(
                                              saldo,
                                              targetFaixa,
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

                                    {isCustomToyCategory && (
                                      <p className="rounded-xl border border-amber-500/35 bg-[var(--color-warning-soft)] px-3 py-1.5 text-[11px] font-semibold text-[var(--raw-marrom)] dark:text-[var(--raw-amarelo)]">
                                        Outra categoria selecionada: dará baixa em{" "}
                                        {targetFaixa} anos •{" "}
                                        {GENERO_LABELS[targetGenero]} (saldo:{" "}
                                        {dispTarget}).
                                      </p>
                                    )}

                                    <div className="flex flex-col sm:flex-row gap-2 items-end">
                                      <div className="flex-1 w-full">
                                        <FieldLabel htmlFor={`toy-num-${c.id}`}>
                                          {eb
                                            ? "Ou liberar e vincular nº do brinquedo (B10 ou 10)"
                                            : "Nº do brinquedo (B10 ou 10)"}
                                        </FieldLabel>
                                        <input
                                          id={`toy-num-${c.id}`}
                                          type="text"
                                          value={toyInputs[c.id] ?? ""}
                                          onChange={(e) =>
                                            setToyInputs((prev) => ({
                                              ...prev,
                                              [c.id]: e.target.value,
                                            }))
                                          }
                                          placeholder="Ex.: B10 ou 10"
                                          className={swissInputClass}
                                        />
                                      </div>
                                      <Button
                                        variant="primary"
                                        size="md"
                                        disabled={actionLoading || dispTarget <= 0}
                                        onClick={() =>
                                          handleVincularBrinquedo(
                                            c.id,
                                            targetFaixa,
                                            targetGenero
                                          )
                                        }
                                        className="shrink-0 w-full sm:w-auto"
                                      >
                                        Vincular B
                                      </Button>
                                    </div>

                                    {dispTarget <= 0 && (
                                      <p className="text-[11px] font-semibold text-[var(--color-danger)]">
                                        Sem saldo em {targetFaixa} (
                                        {GENERO_LABELS[targetGenero]}). Escolha outra faixa
                                        ou gênero acima com estoque livre.
                                      </p>
                                    )}
                                  </>
                                ) : (
                                  <p className="text-xs text-[var(--text-secondary)]">
                                    Vinculação de senha de brinquedo [B] exclusiva para
                                    Administradores.
                                  </p>
                                )}
                              </div>
                            )}

                            {!eb && (
                              dispCat > 0 ? (
                                <div className="pt-2 border-t border-[var(--border-default)] flex flex-wrap items-center justify-between gap-2">
                                  <span className="text-[11px] text-[var(--text-secondary)]">
                                    Não prioritária? Inclua na espera mesmo com brinquedo
                                    livre.
                                  </span>
                                  <Button
                                    type="button"
                                    variant="secondary"
                                    size="sm"
                                    disabled={actionLoading}
                                    onClick={() => handleWaitlistBrinquedo(c, false)}
                                  >
                                    <Clock className="h-3.5 w-3.5" />
                                    Colocar na Espera (Sem prioridade)
                                  </Button>
                                </div>
                              ) : (
                                <div className="pt-2 border-t border-[var(--border-default)] flex flex-wrap items-center justify-between gap-2">
                                  <Button
                                    variant="ink"
                                    size="sm"
                                    disabled={actionLoading}
                                    onClick={() => handleWaitlistBrinquedo(c, true)}
                                  >
                                    Estoque {c.faixa_etaria} ({c.genero}) esgotado — Incluir
                                    na Espera
                                  </Button>
                                </div>
                              )
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Adicionar Criança */}
              <form
                onSubmit={handleAddChild}
                className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-secondary)] p-4 space-y-3"
              >
                <p className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                  <Baby className="h-4 w-4 text-[var(--color-primary)]" />
                  Adicionar nova criança à família
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                  <div className="sm:col-span-2">
                    <FieldLabel htmlFor="nova-cri-nome">Nome da criança</FieldLabel>
                    <input
                      id="nova-cri-nome"
                      type="text"
                      required
                      value={novaCriNome}
                      onChange={(e) => setNovaCriNome(e.target.value)}
                      placeholder="Nome completo"
                      className={swissInputClass}
                    />
                  </div>
                  <div>
                    <FieldLabel htmlFor="nova-cri-idade">Idade (0–17)</FieldLabel>
                    <input
                      id="nova-cri-idade"
                      type="number"
                      min={0}
                      max={17}
                      value={novaCriIdade}
                      onChange={(e) => setNovaCriIdade(e.target.value)}
                      placeholder="Ex.: 7"
                      className={swissInputClass}
                    />
                  </div>
                  <div>
                    <FieldLabel htmlFor="nova-cri-gen">Gênero</FieldLabel>
                    <select
                      id="nova-cri-gen"
                      value={novaCriGen}
                      onChange={(e) =>
                        setNovaCriGen(e.target.value as "feminino" | "masculino")
                      }
                      className={swissSelectClass}
                    >
                      {GENEROS_CRIANCA.map((g) => (
                        <option key={g} value={g}>
                          {g === "feminino" ? "Feminino" : "Masculino"}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="flex flex-col sm:flex-row gap-2 items-end">
                  <div className="flex-1 w-full">
                    <FieldLabel htmlFor="nova-cri-nec">
                      Necessidade especial (opcional)
                    </FieldLabel>
                    <input
                      id="nova-cri-nec"
                      type="text"
                      value={novaCriNec}
                      onChange={(e) => setNovaCriNec(e.target.value)}
                      placeholder="Ex.: TEA, mobilidade reduzida..."
                      className={swissInputClass}
                    />
                  </div>
                  <Button type="submit" variant="pine" size="md" disabled={actionLoading}>
                    <Plus className="h-4 w-4" />
                    Adicionar
                  </Button>
                </div>
              </form>
            </section>
          </div>
        ) : (
          <form onSubmit={handleSaveFamily} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div>
                <FieldLabel htmlFor="edit-fam-resp">Responsável</FieldLabel>
                <input
                  id="edit-fam-resp"
                  type="text"
                  required
                  value={activeForm.nome_responsavel}
                  onChange={(e) =>
                    setFormState({ ...activeForm, nome_responsavel: e.target.value })
                  }
                  className={swissInputClass}
                />
              </div>
              <div>
                <FieldLabel htmlFor="edit-fam-conjuge">Cônjuge autorizado</FieldLabel>
                <input
                  id="edit-fam-conjuge"
                  type="text"
                  value={activeForm.nome_conjuge}
                  onChange={(e) =>
                    setFormState({ ...activeForm, nome_conjuge: e.target.value })
                  }
                  className={swissInputClass}
                />
              </div>
              <div>
                <FieldLabel htmlFor="edit-fam-tel">WhatsApp principal</FieldLabel>
                <input
                  id="edit-fam-tel"
                  type="text"
                  value={activeForm.contato}
                  onChange={(e) =>
                    setFormState({ ...activeForm, contato: e.target.value })
                  }
                  placeholder="(98) 9xxxx-xxxx"
                  className={swissInputClass}
                />
              </div>
              <div>
                <FieldLabel htmlFor="edit-fam-tel2">Telefone secundário</FieldLabel>
                <input
                  id="edit-fam-tel2"
                  type="text"
                  value={activeForm.contato_secundario}
                  onChange={(e) =>
                    setFormState({ ...activeForm, contato_secundario: e.target.value })
                  }
                  className={swissInputClass}
                />
              </div>
              <div>
                <FieldLabel htmlFor="edit-fam-ref">Recado / Referência de contato</FieldLabel>
                <input
                  id="edit-fam-ref"
                  type="text"
                  value={activeForm.referencia_contato}
                  onChange={(e) =>
                    setFormState({ ...activeForm, referencia_contato: e.target.value })
                  }
                  placeholder="Ex.: Vizinha Dona Maria"
                  className={swissInputClass}
                />
              </div>
              <div>
                <FieldLabel htmlFor="edit-fam-status">Status de Contato / Envio</FieldLabel>
                <select
                  id="edit-fam-status"
                  value={activeForm.status_contato}
                  onChange={(e) =>
                    setFormState({
                      ...activeForm,
                      status_contato: e.target.value as StatusContato,
                    })
                  }
                  className={swissSelectClass}
                >
                  {STATUS_CONTATO_OPTIONS.map((st) => (
                    <option key={st} value={st}>
                      {STATUS_CONTATO_META[st].label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <FieldLabel htmlFor="edit-fam-regiao">Região</FieldLabel>
                <select
                  id="edit-fam-regiao"
                  value={activeForm.regiao}
                  onChange={(e) =>
                    setFormState({ ...activeForm, regiao: e.target.value })
                  }
                  className={swissSelectClass}
                >
                  <option value="">Sem região definida</option>
                  {REGIOES_CANONICAS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <FieldLabel htmlFor="edit-fam-email">E-mail (opcional)</FieldLabel>
                <input
                  id="edit-fam-email"
                  type="email"
                  value={activeForm.email}
                  onChange={(e) =>
                    setFormState({ ...activeForm, email: e.target.value })
                  }
                  className={swissInputClass}
                />
              </div>
              <div className="sm:col-span-2">
                <FieldLabel htmlFor="edit-fam-end">Endereço</FieldLabel>
                <input
                  id="edit-fam-end"
                  type="text"
                  value={activeForm.endereco}
                  onChange={(e) =>
                    setFormState({ ...activeForm, endereco: e.target.value })
                  }
                  className={swissInputClass}
                />
              </div>
              <div className="sm:col-span-2">
                <FieldLabel htmlFor="edit-fam-obs">Observação</FieldLabel>
                <input
                  id="edit-fam-obs"
                  type="text"
                  value={activeForm.observacao}
                  onChange={(e) =>
                    setFormState({ ...activeForm, observacao: e.target.value })
                  }
                  className={swissInputClass}
                />
              </div>
              <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3 pt-1">
                <label
                  htmlFor="edit-fam-fav"
                  className="inline-flex min-h-[40px] items-center gap-2 text-xs font-bold text-[var(--text-primary)] cursor-pointer select-none"
                >
                  <input
                    id="edit-fam-fav"
                    type="checkbox"
                    checked={activeForm.favorito}
                    onChange={(e) =>
                      setFormState({ ...activeForm, favorito: e.target.checked })
                    }
                    className="h-4 w-4 accent-amber-500"
                  />
                  Marcar família nos Favoritos
                </label>

                {(activeForm.status_contato === "mensagem_enviada" ||
                  activeForm.status_contato === "confirmado") && (
                  <button
                    type="button"
                    onClick={() =>
                      setFormState({
                        ...activeForm,
                        status_contato: "aguardando_contato",
                      })
                    }
                    className="text-xs font-bold text-[var(--color-primary)] hover:underline cursor-pointer"
                  >
                    Reverter envio para &ldquo;Aguardando contato&rdquo;
                  </button>
                )}
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              {isAdmin && (
                <div className="w-full sm:w-auto">
                  {family.senhas.some((s) => s.status !== "cancelada") ? (
                    <span className="text-[11px] text-[var(--text-muted)]">
                      Exclusão indisponível enquanto houver senha ativa ou entregue.
                    </span>
                  ) : confirmDeleteFamily ? (
                    <div className="flex flex-wrap items-center gap-2 rounded-xl bg-[var(--color-danger-soft)] px-3 py-2 text-xs">
                      <span className="font-semibold text-[var(--color-danger)]">
                        Excluir família e crianças?
                      </span>
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        disabled={actionLoading}
                        onClick={() => setConfirmDeleteFamily(false)}
                      >
                        Cancelar
                      </Button>
                      <Button
                        type="button"
                        variant="danger"
                        size="sm"
                        disabled={actionLoading}
                        onClick={handleDeleteFamily}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Confirmar exclusão
                      </Button>
                    </div>
                  ) : (
                    <Button
                      type="button"
                      variant="danger"
                      size="sm"
                      disabled={actionLoading}
                      onClick={() => setConfirmDeleteFamily(true)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Apagar família
                    </Button>
                  )}
                </div>
              )}

              <Button type="submit" variant="primary" disabled={actionLoading} className="ml-auto">
                {actionLoading ? "Salvando..." : "Salvar Alterações da Ficha"}
              </Button>
            </div>
          </form>
        )}
      </div>
    </Modal>
  );
}

function ChildQuickEditor({
  child,
  disabled,
  onSave,
}: {
  child: Tables<"criancas">;
  disabled: boolean;
  onSave: (nome: string, idade: string, genero: string, nec: string) => void;
}) {
  const [nome, setNome] = useState(child.nome);
  const [idade, setIdade] = useState(child.idade !== null ? String(child.idade) : "");
  const [genero, setGenero] = useState(child.genero ?? "");
  const [nec, setNec] = useState(child.necessidade_especial ?? "");
  const previewFaixa =
    idade.trim() !== ""
      ? calcularFaixaEtaria(Number(idade)) ?? "fora"
      : child.faixa_etaria ?? "sem faixa";

  return (
    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end text-xs">
      <div className="sm:col-span-4">
        <FieldLabel htmlFor={`child-name-${child.id}`}>Nome da criança</FieldLabel>
        <input
          id={`child-name-${child.id}`}
          type="text"
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          className={swissInputClass}
        />
      </div>
      <div className="sm:col-span-2">
        <FieldLabel htmlFor={`child-age-${child.id}`}>
          Idade ({FAIXAS_ETARIAS.includes(previewFaixa as never) ? previewFaixa : previewFaixa})
        </FieldLabel>
        <input
          id={`child-age-${child.id}`}
          type="number"
          min={0}
          max={17}
          value={idade}
          onChange={(e) => setIdade(e.target.value)}
          placeholder="0–17"
          className={swissInputClass}
        />
      </div>
      <div className="sm:col-span-2">
        <FieldLabel htmlFor={`child-gen-${child.id}`}>Gênero</FieldLabel>
        <select
          id={`child-gen-${child.id}`}
          value={genero}
          onChange={(e) => setGenero(e.target.value)}
          className={swissSelectClass}
        >
          <option value="">Selecionar...</option>
          <option value="feminino">Feminino</option>
          <option value="masculino">Masculino</option>
        </select>
      </div>
      <div className="sm:col-span-3">
        <FieldLabel htmlFor={`child-nec-${child.id}`}>Necessidade esp.</FieldLabel>
        <input
          id={`child-nec-${child.id}`}
          type="text"
          value={nec}
          onChange={(e) => setNec(e.target.value)}
          placeholder="Opcional..."
          className={swissInputClass}
        />
      </div>
      <div className="sm:col-span-1">
        <Button
          variant="secondary"
          size="md"
          disabled={disabled}
          onClick={() => onSave(nome, idade, genero, nec)}
          className="w-full px-2"
          title="Salvar dados da criança"
        >
          Salvar
        </Button>
      </div>
    </div>
  );
}
