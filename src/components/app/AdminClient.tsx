"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Calendar,
  Edit3,
  MessageSquareText,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  Users,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  correspondeBuscaTexto,
  traduzirErroRpc,
} from "@/lib/domain/normalizers";
import type { Tables } from "@/types/database.types";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import {
  FieldLabel,
  swissInputClass,
  swissTextareaClass,
} from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { TopbarSlot } from "@/components/layout/HeaderSlotContext";

interface AdminClientProps {
  currentUserId: string;
  activeEdition: Tables<"edicoes"> | null;
  edicoes: Tables<"edicoes">[];
  templates: Tables<"templates_whatsapp">[];
  profiles: Tables<"profiles">[];
}

export function AdminClient({
  currentUserId,
  activeEdition,
  edicoes,
  templates,
  profiles,
}: AdminClientProps) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [, startTransition] = useTransition();

  const [freshProfiles, setFreshProfiles] = useState<
    Record<string, Tables<"profiles">>
  >({});
  const [freshTemplates, setFreshTemplates] = useState<
    Record<string, Tables<"templates_whatsapp"> | null>
  >({});

  const profilesList = useMemo(
    () =>
      Object.keys(freshProfiles).length === 0
        ? profiles
        : profiles.map((p) => freshProfiles[p.id] ?? p),
    [profiles, freshProfiles]
  );

  const templatesList = useMemo(() => {
    const keys = Object.keys(freshTemplates);
    if (keys.length === 0) return templates;
    const baseIds = new Set<string>();
    const out: Tables<"templates_whatsapp">[] = [];
    for (const t of templates) {
      baseIds.add(t.id);
      if (Object.prototype.hasOwnProperty.call(freshTemplates, t.id)) {
        const next = freshTemplates[t.id];
        if (next !== null) out.push(next);
      } else {
        out.push(t);
      }
    }
    for (const id of keys) {
      const next = freshTemplates[id];
      if (next !== null && !baseIds.has(id)) out.unshift(next);
    }
    return out;
  }, [templates, freshTemplates]);

  const [tab, setTab] = useState<"edicoes" | "templates" | "equipe">("edicoes");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "error" | "success";
    message: string;
  } | null>(null);

  const [editingEdition, setEditingEdition] = useState<Partial<Tables<"edicoes">> | null>(
    null
  );
  const [editionMode, setEditionMode] = useState<"create" | "edit">("create");

  const [editingTemplate, setEditingTemplate] = useState<
    Partial<Tables<"templates_whatsapp">> | null
  >(null);
  const [templateMode, setTemplateMode] = useState<"create" | "edit">("create");
  const [teamSearch, setTeamSearch] = useState("");
  const [teamStatusFilter, setTeamStatusFilter] = useState<"todos" | "ativos" | "inativos">("todos");

  const filteredProfiles = useMemo(() => {
    const q = teamSearch.trim();
    return profilesList.filter((p) => {
      if (teamStatusFilter === "ativos" && !p.ativo) return false;
      if (teamStatusFilter === "inativos" && p.ativo) return false;
      if (!q) return true;
      return (
        correspondeBuscaTexto(q, [
          p.nome,
          p.role === "admin" ? "admin administrador" : "voluntario",
        ]) > 0
      );
    });
  }, [profilesList, teamSearch, teamStatusFilter]);

  async function handleSaveEdition(e: React.FormEvent) {
    e.preventDefault();
    if (!editingEdition) return;
    setFeedback(null);
    setSubmitting(true);

    try {
      const anoNum = Number(editingEdition.ano);
      if (!anoNum || anoNum < 2020 || anoNum > 2100) {
        setFeedback({ type: "error", message: "Informe um ano válido (ex.: 2026)." });
        return;
      }

      if (editionMode === "create") {
        const { error } = await supabase.from("edicoes").insert({
          ano: anoNum,
          titulo: (editingEdition.titulo ?? `Natal Solidário ${anoNum}`).trim(),
          status: "rascunho",
          local_retirada: editingEdition.local_retirada?.trim() || null,
          horario_retirada: editingEdition.horario_retirada?.trim() || null,
          data_evento: editingEdition.data_evento || null,
        });
        if (error) {
          setFeedback({ type: "error", message: traduzirErroRpc(error.message) });
          return;
        }
        setFeedback({
          type: "success",
          message: `Edição ${anoNum} criada como rascunho.`,
        });
      } else if (editingEdition.id) {
        const { error } = await supabase
          .from("edicoes")
          .update({
            ano: anoNum,
            titulo: (editingEdition.titulo ?? "").trim(),
            local_retirada: editingEdition.local_retirada?.trim() || null,
            horario_retirada: editingEdition.horario_retirada?.trim() || null,
            data_evento: editingEdition.data_evento || null,
          })
          .eq("id", editingEdition.id);
        if (error) {
          setFeedback({ type: "error", message: traduzirErroRpc(error.message) });
          return;
        }
        setFeedback({
          type: "success",
          message: `Dados da edição ${anoNum} atualizados.`,
        });
      }

      setEditingEdition(null);
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleChangeEditionStatus(
    edicao: Tables<"edicoes">,
    nextStatus: "rascunho" | "ativa" | "encerrada"
  ) {
    if (nextStatus === "ativa" && activeEdition && activeEdition.id !== edicao.id) {
      const ok = window.confirm(
        `Ativar a edição ${edicao.ano} encerrará automaticamente a edição ${activeEdition.ano}. Deseja continuar?`
      );
      if (!ok) return;
    }

    setSubmitting(true);
    setFeedback(null);
    try {
      if (nextStatus === "ativa" && activeEdition && activeEdition.id !== edicao.id) {
        const { error: closeErr } = await supabase
          .from("edicoes")
          .update({ status: "encerrada" })
          .eq("id", activeEdition.id);
        if (closeErr) {
          setFeedback({ type: "error", message: traduzirErroRpc(closeErr.message) });
          return;
        }
      }

      const { error } = await supabase
        .from("edicoes")
        .update({ status: nextStatus })
        .eq("id", edicao.id);

      if (error) {
        setFeedback({ type: "error", message: traduzirErroRpc(error.message) });
        return;
      }

      setFeedback({
        type: "success",
        message: `Edição ${edicao.ano} marcada como "${nextStatus}".`,
      });
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSaveTemplate(e: React.FormEvent) {
    e.preventDefault();
    if (!editingTemplate) return;
    setFeedback(null);
    setSubmitting(true);

    try {
      const payload = {
        titulo: (editingTemplate.titulo ?? "").trim(),
        mensagem: (editingTemplate.mensagem ?? "").trim(),
        ativo: editingTemplate.ativo ?? true,
        edicao_id: editingTemplate.edicao_id ?? activeEdition?.id ?? null,
      };

      if (!payload.titulo || !payload.mensagem) {
        setFeedback({
          type: "error",
          message: "Preencha título e mensagem do template.",
        });
        return;
      }

      if (templateMode === "create") {
        const { data, error } = await supabase
          .from("templates_whatsapp")
          .insert(payload)
          .select("*")
          .single();
        if (error) {
          setFeedback({ type: "error", message: traduzirErroRpc(error.message) });
          return;
        }
        if (data) {
          setFreshTemplates((prev) => ({ ...prev, [data.id]: data }));
        }
        setFeedback({ type: "success", message: "Template criado com sucesso." });
      } else if (editingTemplate.id) {
        const { data, error } = await supabase
          .from("templates_whatsapp")
          .update(payload)
          .eq("id", editingTemplate.id)
          .select("*")
          .single();
        if (error) {
          setFeedback({ type: "error", message: traduzirErroRpc(error.message) });
          return;
        }
        if (data) {
          setFreshTemplates((prev) => ({ ...prev, [data.id]: data }));
        }
        setFeedback({ type: "success", message: "Template atualizado." });
      }

      setEditingTemplate(null);
      startTransition(() => router.refresh());
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleTemplate(tpl: Tables<"templates_whatsapp">) {
    setFeedback(null);
    const nextAtivo = !tpl.ativo;
    setFreshTemplates((prev) => ({
      ...prev,
      [tpl.id]: { ...tpl, ativo: nextAtivo },
    }));
    const { error } = await supabase
      .from("templates_whatsapp")
      .update({ ativo: nextAtivo })
      .eq("id", tpl.id);
    if (error) {
      setFreshTemplates((prev) => ({ ...prev, [tpl.id]: tpl }));
      setFeedback({ type: "error", message: traduzirErroRpc(error.message) });
      return;
    }
    startTransition(() => router.refresh());
  }

  async function handleDeleteTemplate(tpl: Tables<"templates_whatsapp">) {
    if (!window.confirm(`Excluir o template "${tpl.titulo}"?`)) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      const { error } = await supabase
        .from("templates_whatsapp")
        .delete()
        .eq("id", tpl.id);
      if (error) {
        setFeedback({ type: "error", message: traduzirErroRpc(error.message) });
        return;
      }
      setFreshTemplates((prev) => ({ ...prev, [tpl.id]: null }));
      setFeedback({ type: "success", message: "Template removido." });
      startTransition(() => router.refresh());
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUpdateProfile(
    profile: Tables<"profiles">,
    patch: Partial<Pick<Tables<"profiles">, "ativo" | "role">>
  ) {
    if (profile.id === currentUserId) {
      setFeedback({
        type: "error",
        message: "Você não pode alterar seu próprio status ou perfil de Admin aqui.",
      });
      return;
    }

    setFeedback(null);
    setFreshProfiles((prev) => ({
      ...prev,
      [profile.id]: { ...profile, ...patch },
    }));

    const { error } = await supabase
      .from("profiles")
      .update(patch)
      .eq("id", profile.id);
    if (error) {
      setFreshProfiles((prev) => ({ ...prev, [profile.id]: profile }));
      setFeedback({ type: "error", message: traduzirErroRpc(error.message) });
      return;
    }
    setFeedback({
      type: "success",
      message: `Permissões de ${profile.nome} atualizadas.`,
    });
    startTransition(() => router.refresh());
  }

  function renderTemplatePreview(mensagem: string) {
    return mensagem
      .replace(/\{nome\}/g, "Maria da Silva")
      .replace(/\{local\}/g, activeEdition?.local_retirada ?? "Local a definir")
      .replace(/\{horario\}/g, activeEdition?.horario_retirada ?? "Horário a definir");
  }

  return (
    <div className="space-y-5">
      <TopbarSlot subtitle="Gerencie edições anuais, modelos rotativos do WhatsApp e permissões da equipe" />

      {feedback && (
        <Alert
          variant={feedback.type === "error" ? "error" : "success"}
          onClose={() => setFeedback(null)}
        >
          {feedback.message}
        </Alert>
      )}

      {/* Abas estilo ELO (.tab-btn-active / .tab-btn-unselected) */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTab("edicoes")}
          className={`min-h-[44px] inline-flex items-center gap-2 rounded-xl px-3.5 sm:px-4 py-2 text-xs sm:text-sm transition cursor-pointer ${
            tab === "edicoes" ? "tab-btn-active" : "tab-btn-unselected"
          }`}
        >
          <Calendar className="h-4 w-4 shrink-0" />
          Edições ({edicoes.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("templates")}
          className={`min-h-[44px] inline-flex items-center gap-2 rounded-xl px-3.5 sm:px-4 py-2 text-xs sm:text-sm transition cursor-pointer ${
            tab === "templates" ? "tab-btn-active" : "tab-btn-unselected"
          }`}
        >
          <MessageSquareText className="h-4 w-4 shrink-0" />
          Templates WhatsApp ({templatesList.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("equipe")}
          className={`min-h-[44px] inline-flex items-center gap-2 rounded-xl px-3.5 sm:px-4 py-2 text-xs sm:text-sm transition cursor-pointer ${
            tab === "equipe" ? "tab-btn-active" : "tab-btn-unselected"
          }`}
        >
          <Users className="h-4 w-4 shrink-0" />
          Equipe ({profilesList.length})
        </button>
      </div>

      {/* ABA EDIÇÕES */}
      {tab === "edicoes" && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button
              variant="primary"
              size="md"
              onClick={() => {
                setEditionMode("create");
                setEditingEdition({
                  ano: new Date().getFullYear() + 1,
                  titulo: `Natal Solidário ${new Date().getFullYear() + 1}`,
                  local_retirada: activeEdition?.local_retirada ?? "",
                  horario_retirada: activeEdition?.horario_retirada ?? "",
                  data_evento: "",
                });
              }}
            >
              <Plus className="h-4 w-4" />
              Nova Edição
            </Button>
          </div>

          <div className="space-y-3">
            {edicoes.map((ed) => (
              <article
                key={ed.id}
                className="flex flex-col gap-4 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-5 shadow-[var(--shadow-card)] card-contrast sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-lg font-bold text-[var(--text-primary)]">
                      {ed.ano} — {ed.titulo}
                    </span>
                    <Badge
                      tone={
                        ed.status === "ativa"
                          ? "crimson"
                          : ed.status === "encerrada"
                          ? "neutral"
                          : "warning"
                      }
                    >
                      {ed.status}
                    </Badge>
                    {ed.is_historico_importado && (
                      <Badge tone="info">Histórico Consolidado</Badge>
                    )}
                  </div>

                  <p className="text-xs text-[var(--text-secondary)]">
                    Local:{" "}
                    <strong className="text-[var(--text-primary)]">
                      {ed.local_retirada || "—"}
                    </strong>{" "}
                    • Horário:{" "}
                    <strong className="text-[var(--text-primary)]">
                      {ed.horario_retirada || "—"}
                    </strong>
                    {ed.data_evento
                      ? ` • Data: ${new Date(ed.data_evento + "T12:00:00").toLocaleDateString("pt-BR")}`
                      : ""}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setEditionMode("edit");
                      setEditingEdition(ed);
                    }}
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Editar
                  </Button>

                  {ed.status !== "ativa" && !ed.is_historico_importado && (
                    <Button
                      variant="pine"
                      size="sm"
                      disabled={submitting}
                      onClick={() => handleChangeEditionStatus(ed, "ativa")}
                    >
                      Ativar Edição
                    </Button>
                  )}

                  {ed.status === "ativa" && (
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={submitting}
                      onClick={() => handleChangeEditionStatus(ed, "encerrada")}
                    >
                      Encerrar
                    </Button>
                  )}
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* ABA TEMPLATES WHATSAPP */}
      {tab === "templates" && (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-4 sm:flex-row sm:items-center sm:justify-between shadow-[var(--shadow-card)] card-contrast">
            <p className="text-xs text-[var(--text-secondary)]">
              Modelos ativos entram em rotação automática no módulo WhatsApp. Variáveis:{" "}
              <code className="font-mono-data font-bold text-[var(--text-primary)]">
                {"{nome}"}
              </code>
              ,{" "}
              <code className="font-mono-data font-bold text-[var(--text-primary)]">
                {"{local}"}
              </code>{" "}
              e{" "}
              <code className="font-mono-data font-bold text-[var(--text-primary)]">
                {"{horario}"}
              </code>
              .
            </p>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setTemplateMode("create");
                setEditingTemplate({
                  titulo: "",
                  mensagem:
                    "Olá {nome}! Aqui é da equipe do Natal Solidário Àdapo. Estamos atualizando seu cadastro para a entrega em {local} ({horario}). Podemos confirmar sua participação?",
                  ativo: true,
                  edicao_id: activeEdition?.id ?? null,
                });
              }}
              className="shrink-0"
            >
              <Plus className="h-4 w-4" />
              Novo Template
            </Button>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {templatesList.map((tpl) => (
              <article
                key={tpl.id}
                className="flex flex-col justify-between rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-5 space-y-4 shadow-[var(--shadow-card)] card-contrast"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-bold text-[var(--text-primary)]">{tpl.titulo}</h2>
                    <Badge tone={tpl.ativo ? "success" : "neutral"}>
                      {tpl.ativo ? "Ativo na rotação" : "Pausado"}
                    </Badge>
                  </div>
                  <p className="whitespace-pre-line rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] p-3 text-xs text-[var(--text-secondary)] leading-relaxed">
                    {tpl.mensagem}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-default)] pt-3">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={submitting}
                    onClick={() => handleToggleTemplate(tpl)}
                  >
                    {tpl.ativo ? "Pausar" : "Ativar"}
                  </Button>

                  <div className="flex items-center gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setTemplateMode("edit");
                        setEditingTemplate(tpl);
                      }}
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Editar
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      disabled={submitting}
                      onClick={() => handleDeleteTemplate(tpl)}
                      aria-label={`Excluir template ${tpl.titulo}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* ABA EQUIPE */}
      {tab === "equipe" && (
        <div className="space-y-4">
          <Alert variant="info" title="Onboarding e permissões da equipe">
            <div className="flex items-start gap-2 text-xs">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--color-success)] mt-0.5" />
              <div className="space-y-1">
                <p>
                  1) Crie o usuário em <strong>Supabase Authentication → Users</strong>. 2) Todo
                  novo cadastro entra como <strong>Voluntário Inativo</strong>. 3) Clique em{" "}
                  <strong>Ativar</strong> abaixo.
                </p>
                <p className="text-[var(--text-secondary)]">
                  <strong>Voluntário:</strong> visualiza dados e logs de entregas, edita
                  famílias/crianças, faz contato no WhatsApp e inclui na Lista de Espera.{" "}
                  <strong>Admin:</strong> acesso total (vincula/converte senhas C e B, confirma
                  entregas, estoque e configurações).
                </p>
              </div>
            </div>
          </Alert>

          <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-[var(--shadow-card)] card-contrast">
            <div className="relative flex-1">
              <Search
                aria-hidden="true"
                className="h-4 w-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2"
              />
              <input
                id="admin-team-search"
                aria-label="Buscar membro da equipe"
                type="search"
                value={teamSearch}
                onChange={(e) => setTeamSearch(e.target.value)}
                placeholder="Buscar voluntário ou administrador..."
                className={`${swissInputClass} pl-10`}
              />
            </div>

            <div className="grid grid-cols-3 sm:inline-flex w-full sm:w-auto rounded-xl border border-[var(--border-default)] bg-[var(--bg-secondary)] p-1 text-xs font-bold shrink-0">
              {(["todos", "ativos", "inativos"] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setTeamStatusFilter(st)}
                  className={`min-h-[40px] sm:min-h-0 rounded-xl px-2.5 sm:px-3 py-1.5 text-center capitalize transition cursor-pointer ${
                    teamStatusFilter === st
                      ? "bg-[var(--bg-elevated)] text-[var(--color-primary)] shadow-2xs"
                      : "text-[var(--text-secondary)]"
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {/* Lista Mobile Responsiva */}
          <div className="space-y-3 md:hidden">
            {filteredProfiles.map((p) => {
              const isSelf = p.id === currentUserId;
              return (
                <div
                  key={p.id}
                  className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-4 shadow-[var(--shadow-card)] card-contrast space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-bold text-sm text-[var(--text-primary)]">
                        {p.nome}{" "}
                        {isSelf && (
                          <span className="text-xs font-normal text-[var(--text-secondary)]">
                            (você)
                          </span>
                        )}
                      </p>
                      <div className="mt-1 flex flex-wrap gap-1.5">
                        <Badge tone={p.role === "admin" ? "pine" : "neutral"}>
                          {p.role === "admin" ? "Admin" : "Voluntário"}
                        </Badge>
                        <Badge tone={p.ativo ? "success" : "danger"}>
                          {p.ativo ? "Ativo" : "Inativo"}
                        </Badge>
                      </div>
                    </div>
                  </div>
                  {!isSelf && (
                    <div className="flex flex-wrap gap-2 pt-2 border-t border-[var(--border-default)]">
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={submitting}
                        onClick={() =>
                          handleUpdateProfile(p, {
                            role: p.role === "admin" ? "voluntario" : "admin",
                          })
                        }
                      >
                        Tornar {p.role === "admin" ? "Voluntário" : "Admin"}
                      </Button>
                      <Button
                        variant={p.ativo ? "danger" : "pine"}
                        size="sm"
                        disabled={submitting}
                        onClick={() => handleUpdateProfile(p, { ativo: !p.ativo })}
                      >
                        {p.ativo ? "Desativar" : "Ativar"}
                      </Button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Tabela Desktop */}
          <div className="hidden md:block overflow-x-auto rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elevated)] shadow-[var(--shadow-card)] card-contrast">
            <table className="w-full text-left text-sm border-collapse">
              <thead className="border-b border-[var(--border-default)] bg-[var(--bg-secondary)] text-xs uppercase text-[var(--text-secondary)]">
                <tr>
                  <th className="px-4 py-3">Nome</th>
                  <th className="px-4 py-3">Perfil</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-default)]">
                {filteredProfiles.map((p) => {
                  const isSelf = p.id === currentUserId;
                  return (
                    <tr key={p.id} className="hover:bg-[var(--bg-secondary)]/60 transition">
                      <td className="px-4 py-3 font-semibold text-[var(--text-primary)]">
                        {p.nome}{" "}
                        {isSelf && (
                          <span className="ml-1 text-xs font-normal text-[var(--text-secondary)]">
                            (você)
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={p.role === "admin" ? "pine" : "neutral"}>
                          {p.role === "admin" ? "Admin" : "Voluntário"}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={p.ativo ? "success" : "danger"}>
                          {p.ativo ? "Ativo" : "Inativo"}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {!isSelf && (
                          <div className="inline-flex items-center gap-2">
                            <Button
                              variant="secondary"
                              size="sm"
                              disabled={submitting}
                              onClick={() =>
                                handleUpdateProfile(p, {
                                  role: p.role === "admin" ? "voluntario" : "admin",
                                })
                              }
                            >
                              Tornar {p.role === "admin" ? "Voluntário" : "Admin"}
                            </Button>
                            <Button
                              variant={p.ativo ? "danger" : "pine"}
                              size="sm"
                              disabled={submitting}
                              onClick={() =>
                                handleUpdateProfile(p, { ativo: !p.ativo })
                              }
                            >
                              {p.ativo ? "Desativar" : "Ativar"}
                            </Button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Radix de Edição */}
      <Modal
        open={Boolean(editingEdition)}
        onOpenChange={(open) => {
          if (!open) setEditingEdition(null);
        }}
        title={editionMode === "create" ? "Nova Edição" : "Editar Edição"}
        accent="crimson"
      >
        {editingEdition && (
          <form onSubmit={handleSaveEdition} className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <FieldLabel htmlFor="admin-ed-ano">Ano</FieldLabel>
                <input
                  id="admin-ed-ano"
                  type="number"
                  required
                  value={editingEdition.ano ?? ""}
                  onChange={(e) =>
                    setEditingEdition((prev) => ({
                      ...prev,
                      ano: Number(e.target.value),
                    }))
                  }
                  className={swissInputClass}
                />
              </div>
              <div className="sm:col-span-2">
                <FieldLabel htmlFor="admin-ed-titulo">Título</FieldLabel>
                <input
                  id="admin-ed-titulo"
                  type="text"
                  required
                  value={editingEdition.titulo ?? ""}
                  onChange={(e) =>
                    setEditingEdition((prev) => ({
                      ...prev,
                      titulo: e.target.value,
                    }))
                  }
                  className={swissInputClass}
                />
              </div>
            </div>

            <div>
              <FieldLabel htmlFor="admin-ed-local">
                Local de Retirada (usado em {"{local}"})
              </FieldLabel>
              <input
                id="admin-ed-local"
                type="text"
                value={editingEdition.local_retirada ?? ""}
                onChange={(e) =>
                  setEditingEdition((prev) => ({
                    ...prev,
                    local_retirada: e.target.value,
                  }))
                }
                placeholder="Ex.: Sede Comunitária Àdapo - Novo Angelim"
                className={swissInputClass}
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <FieldLabel htmlFor="admin-ed-horario">
                  Horário (usado em {"{horario}"})
                </FieldLabel>
                <input
                  id="admin-ed-horario"
                  type="text"
                  value={editingEdition.horario_retirada ?? ""}
                  onChange={(e) =>
                    setEditingEdition((prev) => ({
                      ...prev,
                      horario_retirada: e.target.value,
                    }))
                  }
                  placeholder="Ex.: 08h às 13h"
                  className={swissInputClass}
                />
              </div>

              <div>
                <FieldLabel htmlFor="admin-ed-data">Data do Evento</FieldLabel>
                <input
                  id="admin-ed-data"
                  type="date"
                  value={editingEdition.data_evento ?? ""}
                  onChange={(e) =>
                    setEditingEdition((prev) => ({
                      ...prev,
                      data_evento: e.target.value,
                    }))
                  }
                  className={swissInputClass}
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" onClick={() => setEditingEdition(null)}>
                Cancelar
              </Button>
              <Button type="submit" variant="primary" disabled={submitting}>
                {submitting ? "Salvando..." : "Salvar"}
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Modal Radix de Template WhatsApp */}
      <Modal
        open={Boolean(editingTemplate)}
        onOpenChange={(open) => {
          if (!open) setEditingTemplate(null);
        }}
        title={templateMode === "create" ? "Novo Template WhatsApp" : "Editar Template"}
        accent="pine"
      >
        {editingTemplate && (
          <form onSubmit={handleSaveTemplate} className="space-y-4">
            <div>
              <FieldLabel htmlFor="admin-tpl-titulo">Título de identificação</FieldLabel>
              <input
                id="admin-tpl-titulo"
                type="text"
                required
                value={editingTemplate.titulo ?? ""}
                onChange={(e) =>
                  setEditingTemplate((prev) => ({
                    ...prev,
                    titulo: e.target.value,
                  }))
                }
                placeholder="Ex.: Contato Padrão - Tom Acolhedor"
                className={swissInputClass}
              />
            </div>

            <div>
              <FieldLabel htmlFor="admin-tpl-msg">
                Mensagem (suporta {"{nome}"}, {"{local}"}, {"{horario}"})
              </FieldLabel>
              <textarea
                id="admin-tpl-msg"
                required
                rows={4}
                value={editingTemplate.mensagem ?? ""}
                onChange={(e) =>
                  setEditingTemplate((prev) => ({
                    ...prev,
                    mensagem: e.target.value,
                  }))
                }
                className={swissTextareaClass}
              />
            </div>

            {editingTemplate.mensagem && (
              <div className="rounded-xl border border-[var(--color-success)]/30 bg-[var(--color-success-soft)] p-3 text-xs text-[var(--color-success)]">
                <p className="font-bold">Pré-visualização:</p>
                <p className="mt-1 whitespace-pre-line leading-relaxed">
                  {renderTemplatePreview(editingTemplate.mensagem)}
                </p>
              </div>
            )}

            <label
              htmlFor="admin-tpl-ativo"
              className="flex min-h-[44px] items-center gap-2.5 text-sm font-medium text-[var(--text-primary)] cursor-pointer"
            >
              <input
                id="admin-tpl-ativo"
                type="checkbox"
                checked={editingTemplate.ativo ?? true}
                onChange={(e) =>
                  setEditingTemplate((prev) => ({
                    ...prev,
                    ativo: e.target.checked,
                  }))
                }
                className="h-5 w-5 accent-[var(--color-success)]"
              />
              Manter ativo na rotação anti-spam
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="secondary" onClick={() => setEditingTemplate(null)}>
                Cancelar
              </Button>
              <Button type="submit" variant="pine" disabled={submitting}>
                {submitting ? "Salvando..." : "Salvar Template"}
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
