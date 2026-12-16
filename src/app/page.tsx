import Link from "next/link";
import {
  ArrowRight,
  Baby,
  CheckCircle2,
  Gift,
  HeartHandshake,
  History,
  MessageCircle,
  Package,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/Badge";
import { CopyPixButton } from "@/components/public/CopyPixButton";
import type { Tables } from "@/types/database.types";

export const dynamic = "force-dynamic";

type PortalResumo = Tables<"portal_resumo_edicoes">;

function CampaignProgressBar({
  value,
  max,
  fillClass,
}: {
  value: number;
  max: number;
  fillClass: string;
}) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div className="mt-3">
      <div className="flex items-center justify-between text-xs text-[var(--text-secondary)] mb-1.5">
        <span>Progresso de entrega</span>
        <span className="font-bold text-[var(--text-primary)] tabular-nums">{pct}%</span>
      </div>
      <div className="h-2.5 w-full rounded-full bg-[var(--bg-secondary)] overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-500 ${fillClass}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export default async function PortalPublicoPage() {
  const supabase = await createClient();

  const [{ data: resumos }, { data: claimsData }] = await Promise.all([
    supabase
      .from("portal_resumo_edicoes")
      .select("*")
      .order("ano", { ascending: false }),
    supabase.auth.getClaims(),
  ]);

  const lista: PortalResumo[] = resumos ?? [];
  const ativa = lista.find((r) => r.status === "ativa") ?? null;
  const encerradas = lista.filter((r) => r.status === "encerrada");
  const isLoggedIn = Boolean(claimsData?.claims?.sub);

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-primary)] text-[var(--text-primary)]">
      <a
        href="#main-content"
        aria-label="Pular para o conteúdo principal"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-[var(--color-primary)] focus:px-4 focus:py-2 focus:text-xs focus:font-bold focus:text-white"
      >
        Pular para o conteúdo principal
      </a>

      {/* Topbar ELO Institucional */}
      <header className="elo-topbar sticky top-0 z-30 border-b border-[var(--border-default)] bg-[var(--bg-elevated)] backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8 min-h-[64px] py-2 flex items-center justify-between gap-2.5 sm:gap-4">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo/logo-adapo-natal.png"
              alt="Instituto Àdapo Natal"
              className="h-8 sm:h-11 w-auto object-contain shrink-0"
            />
            <div className="min-w-0">
              <p className="font-display text-sm sm:text-base font-extrabold leading-tight text-[var(--text-primary)] sm:truncate">
                Natal Solidário Àdapo {ativa ? ativa.ano : 2026}
              </p>
              <p className="text-[11px] text-[var(--text-muted)] sm:truncate">
                • Instituto Àdapo
              </p>
            </div>
          </div>

          <Link
            href={isLoggedIn ? "/app/dashboard" : "/login"}
            aria-label={isLoggedIn ? "Acessar painel operacional" : "Entrar na área da equipe"}
            className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 sm:gap-2 rounded-xl bg-[var(--color-primary)] px-3 sm:px-4 py-2 text-xs sm:text-sm font-bold text-white hover:bg-[var(--color-primary-hover)] transition shadow-xs"
          >
            <span>{isLoggedIn ? "Acessar Painel" : "Área da Equipe"}</span>
            <ArrowRight className="h-4 w-4 shrink-0" />
          </Link>
        </div>
      </header>

      {/* Hero + Placar em Tempo Real sobre Canvas ELO */}
      <main id="main-content" className="flex-1">
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-8 sm:pt-12 pb-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
            <div className="lg:col-span-8 space-y-5">
              <span className="inline-flex items-center gap-2 rounded-full border border-[var(--border-default)] bg-[var(--bg-elevated)] px-4 py-1.5 text-xs sm:text-sm font-bold text-[var(--text-primary)] shadow-xs card-contrast">
                <Sparkles className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                {ativa ? ativa.titulo : "Campanha Comunitária Natalina"} — Abrace uma Família
              </span>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.05]">
                Natal Àdapo{" "}
                <span className="inline-block rounded-2xl bg-[var(--bg-elevated)] px-3.5 py-0.5 text-[var(--color-primary)] shadow-xs card-contrast">
                  {ativa ? ativa.ano : 2026}
                </span>
              </h1>

              <p className="max-w-[58ch] text-base sm:text-lg text-[var(--text-secondary)] leading-relaxed">
                Durante todo o ano fortalecemos a potência das nossas crianças e jovens.
                Agora, é hora de abraçar a família como um todo com cestas básicas,
                brinquedos.
              </p>

              <div className="inline-flex flex-wrap items-center gap-3 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elevated)] px-4 py-2.5 text-xs text-[var(--text-primary)] shadow-xs card-contrast">
                <span>
                  <strong className="text-[var(--color-primary)]">Pix:</strong> adapoprojeto@gmail.com
                </span>
                <CopyPixButton pixKey="adapoprojeto@gmail.com" />
                <span className="text-[var(--text-muted)] hidden sm:inline">•</span>
                <span>
                  <strong className="text-[var(--color-success)]">WhatsApp:</strong> (98) 98503-8023
                </span>
              </div>
            </div>

            {/* Painel de Meta da Campanha */}
            <div className="lg:col-span-4">
              <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-6 text-center shadow-[var(--shadow-card)] card-contrast">
                <div className="flex items-center justify-center gap-2">
                  <Gift className="h-5 w-5 text-[var(--color-primary)]" />
                  <Badge tone="warning">Meta da Edição</Badge>
                </div>

                <p className="mt-4 font-display text-4xl font-extrabold tracking-tight text-[var(--color-primary)] tabular-nums">
                  R$ 37,00
                </p>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  valor unitário de uma cesta básica
                </p>

                <div className="mt-5 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-default)] px-4 py-3">
                  <p className="text-xs font-extrabold tracking-wider uppercase text-[var(--text-primary)]">
                    Meta: 200 Cestas Básicas
                  </p>
                  <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                    Novo Angelim, Vila Sapo e entorno
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Placar em Tempo Real — Bento Grid de 4 KPIs */}
          {ativa ? (
            <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-5 shadow-[var(--shadow-card)] card-contrast">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                    Cestas Básicas
                  </span>
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--color-success-soft)] text-[var(--color-success)]">
                    <Package className="h-5 w-5" />
                  </span>
                </div>
                <div className="mt-3 flex items-baseline gap-2">
                  <span className="font-display text-3xl font-extrabold tabular-nums text-[var(--color-success)]">
                    {ativa.cestas_entregues}
                  </span>
                  <span className="text-xs text-[var(--text-secondary)] tabular-nums">
                    de {ativa.cestas_arrecadadas} arrecadadas
                  </span>
                </div>
                <CampaignProgressBar
                  value={ativa.cestas_entregues}
                  max={ativa.cestas_arrecadadas}
                  fillClass="bg-[var(--color-success)]"
                />
              </div>

              <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-5 shadow-[var(--shadow-card)] card-contrast">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                    Brinquedos
                  </span>
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--color-primary-soft)] text-[var(--color-primary)]">
                    <Gift className="h-5 w-5" />
                  </span>
                </div>
                <div className="mt-3 flex items-baseline gap-2">
                  <span className="font-display text-3xl font-extrabold tabular-nums text-[var(--color-primary)]">
                    {ativa.brinquedos_entregues}
                  </span>
                  <span className="text-xs text-[var(--text-secondary)] tabular-nums">
                    de {ativa.brinquedos_arrecadados} arrecadados
                  </span>
                </div>
                <CampaignProgressBar
                  value={ativa.brinquedos_entregues}
                  max={ativa.brinquedos_arrecadados}
                  fillClass="bg-[var(--color-primary)]"
                />
              </div>

              <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-5 shadow-[var(--shadow-card)] card-contrast">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                    Famílias Atendidas
                  </span>
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--color-secondary-soft)] text-[var(--raw-roxo)]">
                    <Users className="h-5 w-5" />
                  </span>
                </div>
                <p className="mt-3 font-display text-3xl font-extrabold tabular-nums text-[var(--text-primary)]">
                  {ativa.familias_atendidas}
                </p>
                <p className="mt-2 text-xs text-[var(--text-secondary)]">
                  Com entrega confirmada no Dia D
                </p>
              </div>

              <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-5 shadow-[var(--shadow-card)] card-contrast">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                    Crianças Presenteadas
                  </span>
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--color-success-soft)] text-[var(--color-success)]">
                    <Baby className="h-5 w-5" />
                  </span>
                </div>
                <p className="mt-3 font-display text-3xl font-extrabold tabular-nums text-[var(--text-primary)]">
                  {ativa.criancas_atendidas}
                </p>
                <p className="mt-2 text-xs text-[var(--text-secondary)]">
                  Faixas etárias 0–5, 6–10 e 11–17 anos
                </p>
              </div>
            </div>
          ) : (
            <div className="mt-8 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-6 text-sm text-[var(--text-secondary)] shadow-[var(--shadow-card)] card-contrast">
              Nenhuma edição ativa no momento. Confira abaixo o histórico das edições.
            </div>
          )}
        </section>

        {/* Seção Doações + Objetivo + LGPD */}
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-6 sm:p-7 shadow-[var(--shadow-card)] card-contrast flex flex-col justify-between">
              <div>
                <Badge tone="crimson">
                  <HeartHandshake className="h-3.5 w-3.5" />
                  Seja um Parceiro
                </Badge>
                <h2 className="mt-3 font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
                  Recebemos Doações
                </h2>
                <p className="mt-2 text-sm text-[var(--text-secondary)] leading-relaxed">
                  Entre em contato para parceria e firmar o compromisso de responsabilidade
                  social da sua marca ou contribua diretamente com cestas básicas e brinquedos.
                </p>

                <div className="mt-5 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-default)] p-4 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[11px] uppercase tracking-wider text-[var(--color-primary)] font-bold">
                        Chave Pix Oficial
                      </p>
                      <p className="font-mono-data text-sm font-bold text-[var(--text-primary)] break-all">
                        adapoprojeto@gmail.com
                      </p>
                    </div>
                    <CopyPixButton pixKey="adapoprojeto@gmail.com" />
                  </div>

                  <div className="pt-3 border-t border-[var(--border-default)] flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-[var(--text-secondary)]">
                      WhatsApp Oficial:{" "}
                      <strong className="text-[var(--text-primary)]">(98) 98503-8023</strong>
                    </span>
                    <a
                      href="https://wa.me/5598985038023?text=Ol%C3%A1!%20Gostaria%20de%20doar%20ou%20ser%20parceiro%20do%20Natal%20Solid%C3%A1rio%20%C3%80dapo%202026."
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Falar com o Instituto Àdapo no WhatsApp"
                      className="inline-flex min-h-[44px] sm:min-h-[38px] items-center gap-1.5 rounded-xl bg-[var(--color-success)] px-3.5 py-1.5 font-bold text-white hover:brightness-105 transition"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      Falar no WhatsApp
                    </a>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between rounded-xl bg-[var(--color-warning-soft)] border border-[var(--border-default)] px-4 py-3 text-xs">
                <span className="font-semibold text-[var(--text-primary)]">
                  Valor unitário da cesta básica
                </span>
                <span className="rounded-xl bg-[var(--raw-amarelo)] px-3 py-1 font-extrabold text-[#2B2118] tabular-nums">
                  R$ 37,00
                </span>
              </div>
            </div>

            <div className="lg:col-span-7 space-y-6">
              <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-6 sm:p-7 shadow-[var(--shadow-card)] card-contrast">
                <Badge tone="success">Objetivo</Badge>
                <p className="mt-3 text-base text-[var(--text-primary)] leading-relaxed">
                  Promover uma ação de enfrentamento à insegurança alimentar e fortalecimento
                  comunitário, por meio da mobilização de parceiros e da distribuição de
                  cestas básicas a famílias em situação de vulnerabilidade social no Novo
                  Angelim, Vila Sapo e entorno.
                </p>

                <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="flex items-start gap-2.5 rounded-xl bg-[var(--bg-secondary)] p-3.5 border border-[var(--border-default)]">
                    <CheckCircle2 className="h-4 w-4 text-[var(--color-success)] shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-[var(--text-primary)]">
                        Controle real de estoque
                      </p>
                      <p className="mt-0.5 text-[var(--text-secondary)]">
                        Senhas C e B vinculadas apenas mediante doação confirmada no estoque.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5 rounded-xl bg-[var(--bg-secondary)] p-3.5 border border-[var(--border-default)]">
                    <CheckCircle2 className="h-4 w-4 text-[var(--color-success)] shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-[var(--text-primary)]">
                        Lista de espera justa (FIFO)
                      </p>
                      <p className="mt-0.5 text-[var(--text-secondary)]">
                        Famílias podem retirar a cesta e aguardar na fila específica de brinquedos.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-6 flex items-start gap-4 shadow-[var(--shadow-card)] card-contrast">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--color-success-soft)] text-[var(--color-success)]">
                  <ShieldCheck className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="font-display text-lg font-extrabold text-[var(--text-primary)]">
                    Transparência pública com proteção LGPD
                  </h3>
                  <p className="mt-1 text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                    Em conformidade com a Lei Geral de Proteção de Dados, este portal exibe
                    exclusivamente totalizadores numéricos. Nomes, telefones, endereços e dados
                    das crianças permanecem restritos à equipe autorizada.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Histórico de Edições Anteriores */}
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-14">
          <div className="flex items-center gap-2.5 mb-5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--bg-elevated)] text-[var(--color-primary)] border border-[var(--border-default)] card-contrast">
              <History className="h-5 w-5" />
            </span>
            <h2 className="font-display text-2xl font-extrabold tracking-tight">
              Edições Anteriores
            </h2>
          </div>

          {encerradas.length === 0 ? (
            <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-6 text-sm text-[var(--text-secondary)] card-contrast">
              Nenhum histórico cadastrado ainda.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {encerradas.map((ed) => {
                const det =
                  ed.resumo_historico &&
                    typeof ed.resumo_historico === "object" &&
                    !Array.isArray(ed.resumo_historico)
                    ? (ed.resumo_historico as Record<string, unknown>)
                    : null;
                const legado =
                  det?.detalhes_legado &&
                    typeof det.detalhes_legado === "object" &&
                    !Array.isArray(det.detalhes_legado)
                    ? (det.detalhes_legado as Record<string, unknown>)
                    : null;
                const obs =
                  typeof legado?.observacao === "string" ? legado.observacao : null;

                return (
                  <article
                    key={ed.edicao_id}
                    className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-6 shadow-[var(--shadow-card)] card-contrast"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <Badge tone="crimson">Edição {ed.ano}</Badge>
                        <h3 className="mt-2 font-display text-xl font-extrabold text-[var(--text-primary)]">
                          {ed.titulo}
                        </h3>
                      </div>
                      <Badge tone="neutral">Encerrada</Badge>
                    </div>

                    <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div className="rounded-xl bg-[var(--bg-secondary)] p-3 border border-[var(--border-default)]">
                        <p className="text-[11px] font-semibold text-[var(--text-secondary)]">
                          Cestas
                        </p>
                        <p className="mt-1 font-display text-xl font-extrabold tabular-nums text-[var(--color-success)]">
                          {ed.cestas_entregues}
                        </p>
                      </div>
                      <div className="rounded-xl bg-[var(--bg-secondary)] p-3 border border-[var(--border-default)]">
                        <p className="text-[11px] font-semibold text-[var(--text-secondary)]">
                          Brinquedos
                        </p>
                        <p className="mt-1 font-display text-xl font-extrabold tabular-nums text-[var(--color-primary)]">
                          {ed.brinquedos_entregues > 0 ? ed.brinquedos_entregues : "—"}
                        </p>
                      </div>
                      <div className="rounded-xl bg-[var(--bg-secondary)] p-3 border border-[var(--border-default)]">
                        <p className="text-[11px] font-semibold text-[var(--text-secondary)]">
                          Famílias
                        </p>
                        <p className="mt-1 font-display text-xl font-extrabold tabular-nums text-[var(--text-primary)]">
                          {ed.familias_atendidas}
                        </p>
                      </div>
                      <div className="rounded-xl bg-[var(--bg-secondary)] p-3 border border-[var(--border-default)]">
                        <p className="text-[11px] font-semibold text-[var(--text-secondary)]">
                          Crianças
                        </p>
                        <p className="mt-1 font-display text-xl font-extrabold tabular-nums text-[var(--text-primary)]">
                          {ed.criancas_atendidas > 0 ? ed.criancas_atendidas : "—"}
                        </p>
                      </div>
                    </div>

                    {obs && (
                      <p className="mt-4 text-xs text-[var(--text-secondary)] leading-relaxed">
                        {obs}
                      </p>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>

      <footer className="border-t border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] py-6 card-contrast">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs">
          <p className="font-semibold text-[var(--text-primary)]">
            Natal Solidário Àdapo • Pix: adapoprojeto@gmail.com • WhatsApp: (98) 98503-8023
          </p>
          <p>Conformidade LGPD • Instituto Àdapo</p>
        </div>
      </footer>
    </div>
  );
}
