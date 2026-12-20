import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Tables } from "@/types/database.types";

export type UserProfile = Tables<"profiles">;
export type ActiveEdition = Tables<"edicoes">;

export const getActiveUserContext = cache(async (): Promise<{
  profile: UserProfile | null;
  activeEdition: ActiveEdition | null;
  reason?: "unauthenticated" | "inactive" | "no_profile";
}> => {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;

  if (!userId) {
    return { profile: null, activeEdition: null, reason: "unauthenticated" };
  }

  const [{ data: profile }, { data: activeEdition }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", userId).maybeSingle(),
    supabase.from("edicoes").select("*").eq("status", "ativa").maybeSingle(),
  ]);

  if (!profile) {
    return { profile: null, activeEdition: null, reason: "no_profile" };
  }

  if (!profile.ativo) {
    return { profile, activeEdition: null, reason: "inactive" };
  }

  return { profile, activeEdition };
});

export async function requireActiveUser() {
  const ctx = await getActiveUserContext();
  if (ctx.reason === "unauthenticated") {
    redirect("/login");
  }
  if (!ctx.profile || !ctx.profile.ativo) {
    redirect("/login?status=inativo");
  }
  return {
    profile: ctx.profile,
    activeEdition: ctx.activeEdition,
  };
}

export async function requireAdminUser() {
  const ctx = await requireActiveUser();
  if (ctx.profile.role !== "admin") {
    redirect("/app/dashboard?error=acesso_negado");
  }
  return ctx;
}
