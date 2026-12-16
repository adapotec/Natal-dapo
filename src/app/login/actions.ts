"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function loginAction(
  _prevState: { error: string | null },
  formData: FormData
): Promise<{ error: string | null }> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const redirectToRaw = String(formData.get("redirectTo") ?? "/app/dashboard");
  const redirectTo = redirectToRaw.startsWith("/app") ? redirectToRaw : "/app/dashboard";

  if (!email || !password) {
    return { error: "Informe e-mail e senha." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error || !data.user) {
    return { error: "E-mail ou senha inválidos." };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("ativo")
    .eq("id", data.user.id)
    .maybeSingle();

  if (!profile || !profile.ativo) {
    await supabase.auth.signOut();
    return {
      error: "Seu acesso está pendente de ativação ou foi desativado pelo Administrador.",
    };
  }

  revalidatePath("/", "layout");
  redirect(redirectTo);
}
