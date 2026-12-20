import { requireActiveUser } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";
import type { SaldoEstoqueResponse } from "@/lib/domain/constants";
import { BeneficiariosClient } from "@/components/app/BeneficiariosClient";
import type { BeneficiarioCompleto } from "@/components/app/FamiliaFichaModal";

export const dynamic = "force-dynamic";

export default async function BeneficiariosPage({
  searchParams,
}: {
  searchParams: Promise<{
    busca?: string;
    filtro?: string;
    contato?: string;
    regiao?: string;
    pagina?: string;
  }>;
}) {
  const { profile, activeEdition } = await requireActiveUser();
  const params = await searchParams;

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
      .from("beneficiarios")
      .select("*, criancas(*), senhas(*), lista_espera(*)")
      .eq("edicao_id", activeEdition.id)
      .order("nome_responsavel", { ascending: true }),
    supabase.rpc("get_saldo_estoque", { p_edicao_id: activeEdition.id }),
  ]);

  const initialPage = Math.max(
    1,
    Number.parseInt(params.pagina ?? "1", 10) || 1
  );

  return (
    <BeneficiariosClient
      edicaoId={activeEdition.id}
      userId={profile.id}
      isAdmin={profile.role === "admin"}
      beneficiarios={(data as unknown as BeneficiarioCompleto[]) ?? []}
      saldo={(saldoRes.data as unknown as SaldoEstoqueResponse | null) ?? null}
      initialBusca={params.busca ?? ""}
      initialFilter={params.filtro ?? "todos"}
      initialContato={params.contato ?? "todos"}
      initialRegiao={params.regiao ?? "todas"}
      initialPage={initialPage}
    />
  );
}
