import { createClient } from "@/lib/supabase/server";
import { getPortalPhotos } from "@/lib/media/portalPhotos";
import { PortalImmersiveClient } from "@/components/public/PortalImmersiveClient";
import type { Tables } from "@/types/database.types";

export const dynamic = "force-dynamic";

type PortalResumo = Tables<"portal_resumo_edicoes">;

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
  const photos = getPortalPhotos();

  return (
    <PortalImmersiveClient
      ativa={ativa}
      encerradas={encerradas}
      isLoggedIn={isLoggedIn}
      photos={photos}
    />
  );
}
