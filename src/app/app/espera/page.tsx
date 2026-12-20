import { requireActiveUser } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";
import type { SaldoEstoqueResponse } from "@/lib/domain/constants";
import { EsperaClient, type WaitlistEntry } from "@/components/app/EsperaClient";

export const dynamic = "force-dynamic";

export default async function EsperaPage() {
  const { profile, activeEdition } = await requireActiveUser();

  if (!activeEdition) {
    return (
      <div
        role="status"
        aria-label="Aviso de edição inativa"
        className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-6 text-sm text-[var(--text-secondary)] shadow-[var(--shadow-card)] card-contrast"
      >
        Nenhuma edição ativa encontrada.
      </div>
    );
  }

  const supabase = await createClient();
  const [{ data }, saldoRes] = await Promise.all([
    supabase
      .from("lista_espera")
      .select(
        "*, beneficiarios(*, senhas(id, tipo, numero_senha, status)), criancas(*)"
      )
      .eq("edicao_id", activeEdition.id)
      .order("prioridade", { ascending: false })
      .order("created_at", { ascending: true }),
    supabase.rpc("get_saldo_estoque", { p_edicao_id: activeEdition.id }),
  ]);

  return (
    <EsperaClient
      edicaoId={activeEdition.id}
      isAdmin={profile.role === "admin"}
      items={(data as unknown as WaitlistEntry[]) ?? []}
      saldo={(saldoRes.data as unknown as SaldoEstoqueResponse | null) ?? null}
    />
  );
}
