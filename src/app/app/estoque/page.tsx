import { requireAdminUser } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";
import type { SaldoEstoqueResponse } from "@/lib/domain/constants";
import { EstoqueClient } from "@/components/app/EstoqueClient";

export const dynamic = "force-dynamic";

export default async function EstoquePage() {
  const { profile, activeEdition } = await requireAdminUser();
  if (!activeEdition) {
    return (
      <div
        role="status"
        aria-label="Aviso de edição inativa"
        className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-6 text-sm text-[var(--text-secondary)] shadow-[var(--shadow-card)] card-contrast"
      >
        Ative uma edição em Configurações antes de lançar estoque.
      </div>
    );
  }

  const supabase = await createClient();
  const [saldoRes, { data: movCestas }, { data: movBrinquedos }] = await Promise.all([
    supabase.rpc("get_saldo_estoque", { p_edicao_id: activeEdition.id }),
    supabase
      .from("estoque_cestas")
      .select("*")
      .eq("edicao_id", activeEdition.id)
      .order("created_at", { ascending: false })
      .limit(30),
    supabase
      .from("estoque_brinquedos")
      .select("*")
      .eq("edicao_id", activeEdition.id)
      .order("created_at", { ascending: false })
      .limit(30),
  ]);

  return (
    <EstoqueClient
      edicaoId={activeEdition.id}
      userId={profile.id}
      saldo={(saldoRes.data as unknown as SaldoEstoqueResponse | null) ?? null}
      movCestas={movCestas ?? []}
      movBrinquedos={movBrinquedos ?? []}
    />
  );
}
