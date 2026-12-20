"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowDownUp, Boxes, Gift, Package, Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  FAIXAS_ETARIAS,
  GENEROS_ESTOQUE,
  GENERO_LABELS,
  type SaldoEstoqueResponse,
} from "@/lib/domain/constants";
import { traduzirErroRpc } from "@/lib/domain/normalizers";
import type { Tables } from "@/types/database.types";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import {
  FieldLabel,
  swissInputClass,
  swissSelectClass,
} from "@/components/ui/Field";
import { TopbarSlot } from "@/components/layout/HeaderSlotContext";

interface EstoqueClientProps {
  edicaoId: string;
  userId: string;
  saldo: SaldoEstoqueResponse | null;
  movCestas: Tables<"estoque_cestas">[];
  movBrinquedos: Tables<"estoque_brinquedos">[];
}

export function EstoqueClient({
  edicaoId,
  userId,
  saldo,
  movCestas,
  movBrinquedos,
}: EstoqueClientProps) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [, startTransition] = useTransition();

  const [freshSaldo, setFreshSaldo] = useState<SaldoEstoqueResponse | null>(null);
  const [addedCestas, setAddedCestas] = useState<Tables<"estoque_cestas">[]>([]);
  const [addedBrinquedos, setAddedBrinquedos] = useState<
    Tables<"estoque_brinquedos">[]
  >([]);

  const saldoAtual = freshSaldo ?? saldo;

  const listaCestas = useMemo(() => {
    const baseIds = new Set(movCestas.map((m) => m.id));
    const extras = addedCestas.filter((m) => !baseIds.has(m.id));
    return [...extras, ...movCestas];
  }, [addedCestas, movCestas]);

  const listaBrinquedos = useMemo(() => {
    const baseIds = new Set(movBrinquedos.map((m) => m.id));
    const extras = addedBrinquedos.filter((m) => !baseIds.has(m.id));
    return [...extras, ...movBrinquedos];
  }, [addedBrinquedos, movBrinquedos]);

  const [cestaTipo, setCestaTipo] = useState<"entrada" | "ajuste_saida">("entrada");
  const [cestaQtd, setCestaQtd] = useState("");
  const [cestaOrigem, setCestaOrigem] = useState("");
  const [cestaLoading, setCestaLoading] = useState(false);

  const [brinqTipo, setBrinqTipo] = useState<"entrada" | "ajuste_saida">("entrada");
  const [brinqQtd, setBrinqQtd] = useState("");
  const [brinqFaixa, setBrinqFaixa] =
    useState<(typeof FAIXAS_ETARIAS)[number]>("0-5");
  const [brinqGenero, setBrinqGenero] =
    useState<(typeof GENEROS_ESTOQUE)[number]>("unissex");
  const [brinqOrigem, setBrinqOrigem] = useState("");
  const [brinqLoading, setBrinqLoading] = useState(false);

  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    msg: string;
  } | null>(null);

  async function handleAddCesta(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    const qtd = Number(cestaQtd);
    if (!Number.isInteger(qtd) || qtd <= 0 || !cestaOrigem.trim()) {
      setFeedback({
        type: "err",
        msg: "Informe quantidade positiva e origem/motivo.",
      });
      return;
    }

    setCestaLoading(true);
    const { data, error } = await supabase
      .from("estoque_cestas")
      .insert({
        edicao_id: edicaoId,
        tipo_movimento: cestaTipo,
        quantidade: qtd,
        origem: cestaOrigem.trim(),
        created_by: userId,
      })
      .select("*")
      .single();

    if (error) {
      setCestaLoading(false);
      setFeedback({ type: "err", msg: traduzirErroRpc(error.message) });
      return;
    }
    if (data) {
      setAddedCestas((prev) => [data, ...prev]);
    }
    const { data: nextSaldo } = await supabase.rpc("get_saldo_estoque", {
      p_edicao_id: edicaoId,
    });
    if (nextSaldo) {
      setFreshSaldo(nextSaldo as unknown as SaldoEstoqueResponse);
    }
    setCestaLoading(false);
    setCestaQtd("");
    setCestaOrigem("");
    setFeedback({ type: "ok", msg: "Movimentação de cestas registrada!" });
    startTransition(() => router.refresh());
  }

  async function handleAddBrinquedo(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    const qtd = Number(brinqQtd);
    if (!Number.isInteger(qtd) || qtd <= 0 || !brinqOrigem.trim()) {
      setFeedback({
        type: "err",
        msg: "Informe quantidade positiva e origem/motivo.",
      });
      return;
    }

    setBrinqLoading(true);
    const { data, error } = await supabase
      .from("estoque_brinquedos")
      .insert({
        edicao_id: edicaoId,
        tipo_movimento: brinqTipo,
        quantidade: qtd,
        faixa_etaria: brinqFaixa,
        genero: brinqGenero,
        origem: brinqOrigem.trim(),
        created_by: userId,
      })
      .select("*")
      .single();

    if (error) {
      setBrinqLoading(false);
      setFeedback({ type: "err", msg: traduzirErroRpc(error.message) });
      return;
    }
    if (data) {
      setAddedBrinquedos((prev) => [data, ...prev]);
    }
    const { data: nextSaldo } = await supabase.rpc("get_saldo_estoque", {
      p_edicao_id: edicaoId,
    });
    if (nextSaldo) {
      setFreshSaldo(nextSaldo as unknown as SaldoEstoqueResponse);
    }
    setBrinqLoading(false);
    setBrinqQtd("");
    setBrinqOrigem("");
    setFeedback({ type: "ok", msg: "Movimentação de brinquedos registrada!" });
    startTransition(() => router.refresh());
  }

  return (
    <div className="space-y-6">
      <TopbarSlot subtitle="Controle de entradas e ajustes no saldo físico da edição" />

      {feedback && (
        <Alert
          variant={feedback.type === "ok" ? "success" : "error"}
          onClose={() => setFeedback(null)}
        >
          {feedback.msg}
        </Alert>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-5 sm:p-6 shadow-[var(--shadow-card)] card-contrast">
          <div className="flex items-center gap-3 mb-4 pb-3 border-b border-[var(--border-default)]">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--color-success-soft)] text-[var(--color-success)]">
              <Package className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                Cestas Básicas
              </h2>
              <p className="text-xs text-[var(--text-secondary)] tabular-nums">
                Disponível:{" "}
                <strong className="text-[var(--color-success)]">
                  {saldoAtual?.cestas.disponivel ?? 0}
                </strong>{" "}
                ({saldoAtual?.cestas.usadas ?? 0} usadas de {saldoAtual?.cestas.arrecadado ?? 0})
              </p>
            </div>
          </div>

          <form onSubmit={handleAddCesta} className="space-y-3.5">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel htmlFor="cesta-movimento">Movimento</FieldLabel>
                <select
                  id="cesta-movimento"
                  value={cestaTipo}
                  onChange={(e) =>
                    setCestaTipo(e.target.value as "entrada" | "ajuste_saida")
                  }
                  className={swissSelectClass}
                >
                  <option value="entrada">Entrada (+)</option>
                  <option value="ajuste_saida">Ajuste / Estorno (-)</option>
                </select>
              </div>
              <div>
                <FieldLabel htmlFor="cesta-qtd">Quantidade</FieldLabel>
                <input
                  id="cesta-qtd"
                  type="number"
                  min={1}
                  required
                  value={cestaQtd}
                  onChange={(e) => setCestaQtd(e.target.value)}
                  placeholder="Ex.: 50"
                  className={swissInputClass}
                />
              </div>
            </div>

            <div>
              <FieldLabel htmlFor="cesta-origem">Origem / Doador / Motivo</FieldLabel>
              <input
                id="cesta-origem"
                type="text"
                required
                value={cestaOrigem}
                onChange={(e) => setCestaOrigem(e.target.value)}
                placeholder="Ex.: Doação Empresa X ou Campanha PIX"
                className={swissInputClass}
              />
            </div>

            <Button
              type="submit"
              variant="pine"
              size="md"
              disabled={cestaLoading}
              className="w-full"
            >
              <Plus className="h-4 w-4" />
              {cestaLoading ? "Salvando..." : "Registrar Cestas"}
            </Button>
          </form>
        </section>

        <section className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-5 sm:p-6 shadow-[var(--shadow-card)] card-contrast">
          <div className="flex items-center gap-3 mb-4 pb-3 border-b border-[var(--border-default)]">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--color-primary-soft)] text-[var(--color-primary)]">
              <Gift className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                Brinquedos
              </h2>
              <p className="text-xs text-[var(--text-secondary)] tabular-nums">
                Disponível:{" "}
                <strong className="text-[var(--color-primary)]">
                  {saldoAtual?.brinquedos_total.disponivel ?? 0}
                </strong>{" "}
                ({saldoAtual?.brinquedos_total.usadas ?? 0} usados de{" "}
                {saldoAtual?.brinquedos_total.arrecadado ?? 0})
              </p>
            </div>
          </div>

          <form onSubmit={handleAddBrinquedo} className="space-y-3.5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div>
                <FieldLabel htmlFor="brinq-mov">Movimento</FieldLabel>
                <select
                  id="brinq-mov"
                  value={brinqTipo}
                  onChange={(e) =>
                    setBrinqTipo(e.target.value as "entrada" | "ajuste_saida")
                  }
                  className={swissSelectClass}
                >
                  <option value="entrada">Entrada (+)</option>
                  <option value="ajuste_saida">Ajuste (-)</option>
                </select>
              </div>
              <div>
                <FieldLabel htmlFor="brinq-faixa">Faixa</FieldLabel>
                <select
                  id="brinq-faixa"
                  value={brinqFaixa}
                  onChange={(e) =>
                    setBrinqFaixa(e.target.value as (typeof FAIXAS_ETARIAS)[number])
                  }
                  className={swissSelectClass}
                >
                  {FAIXAS_ETARIAS.map((f) => (
                    <option key={f} value={f}>
                      {f} anos
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <FieldLabel htmlFor="brinq-genero">Gênero</FieldLabel>
                <select
                  id="brinq-genero"
                  value={brinqGenero}
                  onChange={(e) =>
                    setBrinqGenero(e.target.value as (typeof GENEROS_ESTOQUE)[number])
                  }
                  className={swissSelectClass}
                >
                  {GENEROS_ESTOQUE.map((g) => (
                    <option key={g} value={g}>
                      {GENERO_LABELS[g]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <FieldLabel htmlFor="brinq-qtd">Qtd.</FieldLabel>
                <input
                  id="brinq-qtd"
                  type="number"
                  min={1}
                  required
                  value={brinqQtd}
                  onChange={(e) => setBrinqQtd(e.target.value)}
                  placeholder="Ex.: 20"
                  className={swissInputClass}
                />
              </div>
            </div>

            <div>
              <FieldLabel htmlFor="brinq-origem">Origem / Doador / Motivo</FieldLabel>
              <input
                id="brinq-origem"
                type="text"
                required
                value={brinqOrigem}
                onChange={(e) => setBrinqOrigem(e.target.value)}
                placeholder="Ex.: Igreja Parceira / Compra Coletiva"
                className={swissInputClass}
              />
            </div>

            <Button
              type="submit"
              variant="primary"
              size="md"
              disabled={brinqLoading}
              className="w-full"
            >
              <Plus className="h-4 w-4" />
              {brinqLoading ? "Salvando..." : "Registrar Brinquedos"}
            </Button>
          </form>
        </section>
      </div>

      {/* Matriz Detalhada por Faixa Etária e Gênero (apoio aos lançamentos) */}
      <section
        aria-label="Saldo detalhado de brinquedos por faixa e gênero"
        className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-5 shadow-[var(--shadow-card)] card-contrast"
      >
        <div className="flex items-center gap-2.5 mb-3">
          <Boxes className="h-4 w-4 text-[var(--color-primary)]" />
          <h3 className="font-display font-bold text-base text-[var(--text-primary)]">
            Saldo Atual de Brinquedos por Faixa Etária &amp; Gênero
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[440px] text-sm">
            <thead>
              <tr className="border-b border-[var(--border-default)] text-left text-xs uppercase tracking-wider text-[var(--text-muted)]">
                <th className="py-2 pr-4">Faixa</th>
                <th className="py-2 px-3">Feminino</th>
                <th className="py-2 px-3">Masculino</th>
                <th className="py-2 px-3">Unissex (Reserva)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-default)]">
              {FAIXAS_ETARIAS.map((faixa) => (
                <tr key={faixa} className="hover:bg-[var(--bg-secondary)]/50">
                  <td className="py-3 pr-4 font-bold text-[var(--text-primary)]">
                    {faixa} anos
                  </td>
                  {GENEROS_ESTOQUE.map((gen) => {
                    const item = saldoAtual?.brinquedos_matriz.find(
                      (b) => b.faixa_etaria === faixa && b.genero === gen
                    );
                    const disp = item?.disponivel ?? 0;
                    return (
                      <td key={gen} className="py-3 px-3 tabular-nums">
                        <span
                          className={`font-extrabold ${
                            disp > 0
                              ? "text-[var(--color-success)]"
                              : "text-[var(--text-muted)]"
                          }`}
                        >
                          {disp}
                        </span>
                        <span className="text-xs text-[var(--text-secondary)] ml-1.5">
                          ({item?.usadas ?? 0}/{item?.arrecadado ?? 0})
                        </span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-5 shadow-[var(--shadow-card)] card-contrast">
          <h3 className="font-display font-bold text-base mb-3 flex items-center gap-2 border-b border-[var(--border-default)] pb-2.5 text-[var(--text-primary)]">
            <ArrowDownUp className="h-4 w-4 text-[var(--color-success)]" />
            Últimos lançamentos — Cestas
          </h3>
          {listaCestas.length === 0 ? (
            <p className="text-sm text-[var(--text-secondary)]">
              Nenhuma movimentação registrada.
            </p>
          ) : (
            <ul className="divide-y divide-[var(--border-default)] text-sm">
              {listaCestas.map((m) => (
                <li key={m.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-[var(--text-primary)]">{m.origem}</p>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {new Date(m.created_at).toLocaleString("pt-BR")}
                    </p>
                  </div>
                  <Badge tone={m.tipo_movimento === "entrada" ? "success" : "danger"}>
                    {m.tipo_movimento === "entrada" ? "+" : "-"}
                    {m.quantidade}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-5 shadow-[var(--shadow-card)] card-contrast">
          <h3 className="font-display font-bold text-base mb-3 flex items-center gap-2 border-b border-[var(--border-default)] pb-2.5 text-[var(--text-primary)]">
            <ArrowDownUp className="h-4 w-4 text-[var(--color-primary)]" />
            Últimos lançamentos — Brinquedos
          </h3>
          {listaBrinquedos.length === 0 ? (
            <p className="text-sm text-[var(--text-secondary)]">
              Nenhuma movimentação registrada.
            </p>
          ) : (
            <ul className="divide-y divide-[var(--border-default)] text-sm">
              {listaBrinquedos.map((m) => (
                <li key={m.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-[var(--text-primary)]">
                      {m.origem}{" "}
                      <span className="text-xs text-[var(--text-secondary)] font-normal">
                        ({m.faixa_etaria} • {m.genero})
                      </span>
                    </p>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {new Date(m.created_at).toLocaleString("pt-BR")}
                    </p>
                  </div>
                  <Badge tone={m.tipo_movimento === "entrada" ? "success" : "danger"}>
                    {m.tipo_movimento === "entrada" ? "+" : "-"}
                    {m.quantidade}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
