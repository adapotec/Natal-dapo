import { requireActiveUser } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";
import {
  EntregaClient,
  type BeneficiarioEntrega,
} from "@/components/app/EntregaClient";

export const dynamic = "force-dynamic";

export default async function EntregaPage() {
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
  const [{ data: beneficiarios }, { data: profiles }] = await Promise.all([
    supabase
      .from("beneficiarios")
      .select("*, criancas(*), senhas(*), lista_espera(*)")
      .eq("edicao_id", activeEdition.id)
      .order("nome_responsavel", { ascending: true }),
    supabase.from("profiles").select("id, nome"),
  ]);

  const profileNames: Record<string, string> = {};
  for (const p of profiles ?? []) {
    profileNames[p.id] = p.nome;
  }

  return (
    <EntregaClient
      edicaoTitulo={activeEdition.titulo}
      isAdmin={profile.role === "admin"}
      beneficiarios={(beneficiarios as unknown as BeneficiarioEntrega[]) ?? []}
      profileNames={profileNames}
    />
  );
}
