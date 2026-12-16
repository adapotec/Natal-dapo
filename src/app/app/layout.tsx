import { AppShell } from "@/components/app/AppShell";
import { requireActiveUser } from "@/lib/supabase/auth";

export const dynamic = "force-dynamic";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { profile, activeEdition } = await requireActiveUser();

  return (
    <AppShell profile={profile} activeEdition={activeEdition}>
      {children}
    </AppShell>
  );
}
