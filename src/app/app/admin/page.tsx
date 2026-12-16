import { requireAdminUser } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";
import { AdminClient } from "@/components/app/AdminClient";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const { profile, activeEdition } = await requireAdminUser();
  const supabase = await createClient();

  const [{ data: edicoes }, { data: templates }, { data: profiles }] =
    await Promise.all([
      supabase.from("edicoes").select("*").order("ano", { ascending: false }),
      supabase
        .from("templates_whatsapp")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase.from("profiles").select("*").order("nome", { ascending: true }),
    ]);

  return (
    <AdminClient
      currentUserId={profile.id}
      activeEdition={activeEdition}
      edicoes={edicoes ?? []}
      templates={templates ?? []}
      profiles={profiles ?? []}
    />
  );
}
