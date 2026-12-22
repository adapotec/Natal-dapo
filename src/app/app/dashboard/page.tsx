import Link from "next/link";
import { requireActiveUser } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";
import type { SaldoEstoqueResponse } from "@/lib/domain/constants";
import {
  DashboardAnalyticsClient,
  type DashboardData,
} from "@/components/app/DashboardAnalyticsClient";

export const dynamic = "force-dynamic";

interface BeneficiarioAggRow {
  id: string;
  status_contato: string;
  regiao: string | null;
  pendencias_validacao: string | null;
  senhas: Array<{ tipo: string; status: string }>;
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const [{ activeEdition }, params] = await Promise.all([
    requireActiveUser(),
    searchParams,
  ]);
  const supabase = await createClient();

  if (!activeEdition) {
    return (
      <div
        role="status"
        aria-label="Aviso de edição inativa"
        className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-8 text-center shadow-[var(--shadow-card)] card-contrast"
      >
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-[var(--text-primary)]">
          Nenhuma edição ativa
        </h1>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          Peça ao Administrador para criar ou ativar uma edição em{" "}
          <Link
            href="/app/admin"
            aria-label="Abrir configurações para ativar edição"
            className="font-bold text-[var(--color-primary)] underline"
          >
            Configurações
          </Link>
          .
        </p>
      </div>
    );
  }

  const [saldoRes, { data: benRows }, { data: esperaRows }, { data: logRows }] =
    await Promise.all([
      supabase.rpc("get_saldo_estoque", { p_edicao_id: activeEdition.id }),
      supabase
        .from("beneficiarios")
        .select("id, status_contato, regiao, pendencias_validacao, senhas(tipo, status)")
        .eq("edicao_id", activeEdition.id),
      supabase
        .from("lista_espera")
        .select("tipo")
        .eq("edicao_id", activeEdition.id)
        .eq("status", "aguardando"),
      supabase
        .from("logs_movimentacoes")
        .select(
          "id, categoria, acao, titulo, descricao, ator_nome, beneficiario_id, created_at"
        )
        .eq("edicao_id", activeEdition.id)
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(11),
    ]);

  const saldo = saldoRes.data as unknown as SaldoEstoqueResponse | null;
  const familias = (benRows as unknown as BeneficiarioAggRow[]) ?? [];
  const totalFamilias = familias.length;

  let aguardandoContato = 0;
  let mensagemEnviada = 0;
  let confirmados = 0;
  let semRetornoOuInvalido = 0;
  let pendenciasCount = 0;
  let familiasComCesta = 0;
  let entregasConfirmadas = 0;
  let aguardandoPortaria = 0;
  let senhasAtivasTotal = 0;

  const regionMap = new Map<string, { total: number; comSenha: number }>();

  for (const f of familias) {
    if (f.status_contato === "aguardando_contato") aguardandoContato++;
    else if (f.status_contato === "mensagem_enviada") mensagemEnviada++;
    else if (f.status_contato === "confirmado") confirmados++;
    else if (
      f.status_contato === "sem_resposta" ||
      f.status_contato === "numero_invalido"
    ) {
      semRetornoOuInvalido++;
    }

    if (f.pendencias_validacao) pendenciasCount++;

    const activeTickets = (f.senhas ?? []).filter((s) => s.status !== "cancelada");
    const hasCesta = activeTickets.some((s) => s.tipo === "cesta");
    if (hasCesta) familiasComCesta++;

    for (const t of activeTickets) {
      senhasAtivasTotal++;
      if (t.status === "entregue") entregasConfirmadas++;
      else if (t.status === "senha_entregue") aguardandoPortaria++;
    }

    const regKey = f.regiao?.trim() || "Sem região";
    const prev = regionMap.get(regKey) ?? { total: 0, comSenha: 0 };
    prev.total++;
    if (hasCesta) prev.comSenha++;
    regionMap.set(regKey, prev);
  }

  const esperaTotal = (esperaRows ?? []).length;
  const pct = (part: number) =>
    totalFamilias > 0 ? Math.round((part / totalFamilias) * 100) : 0;

  const regioes = Array.from(regionMap.entries())
    .sort((a, b) => b[1].total - a[1].total)
    .slice(0, 6)
    .map(([nome, st]) => ({
      nome,
      total: st.total,
      comSenha: st.comSenha,
      pct: st.total > 0 ? Math.round((st.comSenha / st.total) * 100) : 0,
    }));

  const findToy = (faixa: "0-5" | "6-10" | "11-17", gen: "feminino" | "masculino" | "unissex") => {
    const match = saldo?.brinquedos_matriz.find(
      (m) => m.faixa_etaria === faixa && m.genero === gen
    );
    return {
      disponivel: match?.disponivel ?? 0,
      arrecadado: match?.arrecadado ?? 0,
      usadas: match?.usadas ?? 0,
    };
  };

  const rawLogs = logRows ?? [];
  const data: DashboardData = {
    edicaoId: activeEdition.id,
    edicaoTitulo: activeEdition.titulo,
    localRetirada: activeEdition.local_retirada ?? "Local a definir",
    horarioRetirada: activeEdition.horario_retirada ?? "Horário a definir",
    totalFamilias,
    familiasComCesta,
    metaCestas: 200,
    cestas: saldo?.cestas ?? { arrecadado: 0, usadas: 0, disponivel: 0 },
    brinquedos: saldo?.brinquedos_total ?? { arrecadado: 0, usadas: 0, disponivel: 0 },
    entregasConfirmadas,
    aguardandoPortaria,
    senhasAtivasTotal,
    esperaTotal,
    pendenciasCount,
    initialLogs: rawLogs.slice(0, 10),
    initialHasMoreLogs: rawLogs.length > 10,
    funnel: [
      {
        id: "aguardando",
        label: "Aguardando Contato (WhatsApp)",
        hint: "Famílias prontas para primeiro contato",
        count: aguardandoContato,
        pct: pct(aguardandoContato),
        tone: "primary",
        href: "/app/beneficiarios?contato=aguardando_contato",
      },
      {
        id: "enviadas",
        label: "Mensagem Enviada (Aguard. Retorno)",
        hint: "Aguardando família responder confirmando retirada",
        count: mensagemEnviada,
        pct: pct(mensagemEnviada),
        tone: "warning",
        href: "/app/beneficiarios?contato=mensagem_enviada",
      },
      {
        id: "confirmados",
        label: "Confirmaram Presença",
        hint: "Responderam e confirmaram retirada no horário combinado",
        count: confirmados,
        pct: pct(confirmados),
        tone: "success",
        href: "/app/beneficiarios?contato=confirmado",
      },
      {
        id: "senhas",
        label: "Com Senha C Vinculada",
        hint: "Cestas básicas reservadas por código",
        count: familiasComCesta,
        pct: pct(familiasComCesta),
        tone: "success",
        href: "/app/beneficiarios?filtro=com_senha",
      },
      {
        id: "atencao",
        label: "Sem Resposta / Revisar Contato",
        hint: `${pendenciasCount} cadastros com pendência de validação`,
        count: semRetornoOuInvalido,
        pct: pct(semRetornoOuInvalido),
        tone: "warning",
        href: "/app/beneficiarios?filtro=pendencias",
      },
      {
        id: "espera",
        label: "Lista de Espera Ativa (FIFO)",
        hint: "Aguardando cesta básica ou brinquedo",
        count: esperaTotal,
        pct: pct(esperaTotal),
        tone: "danger",
        href: "/app/espera",
      },
    ],
    regioes,
    toyBands: (["0-5", "6-10", "11-17"] as const).map((faixa) => ({
      faixa,
      feminino: findToy(faixa, "feminino"),
      masculino: findToy(faixa, "masculino"),
      unissex: findToy(faixa, "unissex"),
    })),
  };

  return (
    <DashboardAnalyticsClient
      data={data}
      accessDenied={params.error === "acesso_negado"}
    />
  );
}
