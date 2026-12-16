"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { MobileNavProvider } from "@/components/layout/MobileNavContext";
import { HeaderSlotProvider } from "@/components/layout/HeaderSlotContext";
import { Sidebar } from "@/components/layout/Sidebar";
import { Topbar } from "@/components/layout/Topbar";

interface AppShellProps {
  profile: {
    id: string;
    nome: string;
    role: string;
  };
  activeEdition: {
    id: string;
    ano: number;
    titulo: string;
  } | null;
  children: React.ReactNode;
}

const ROUTE_META: Array<{ prefix: string; title: string; subtitle: string }> = [
  {
    prefix: "/app/dashboard",
    title: "Dashboard",
    subtitle: "Indicadores gerais do Projeto",
  },
  {
    prefix: "/app/beneficiarios",
    title: "Famílias & Contato",
    subtitle: "Lista unificada para WhatsApp, ficha cadastral e senhas C/B",
  },
  {
    prefix: "/app/chamamento",
    title: "Famílias & Contato",
    subtitle: "Lista unificada para WhatsApp, ficha cadastral e senhas C/B",
  },
  {
    prefix: "/app/entrega",
    title: "Entrega de cestas",
    subtitle: "Check-in na portaria e trava atômica anti-duplicidade",
  },
  {
    prefix: "/app/espera",
    title: "Lista de Espera (FIFO)",
    subtitle: "Filas cronológicas de cestas básicas e brinquedos",
  },
  {
    prefix: "/app/estoque",
    title: "Estoque",
    subtitle: "Controle físico de doações por categoria",
  },
  {
    prefix: "/app/admin",
    title: "Configurações",
    subtitle: "Edições anuais, templates de WhatsApp e permissões da equipe",
  },
];

export function AppShell({ profile, activeEdition, children }: AppShellProps) {
  const pathname = usePathname();
  const meta =
    ROUTE_META.find((r) => pathname.startsWith(r.prefix)) ?? {
      title: "Natal Solidário Àdapo",
      subtitle: "Sistema ELO — Instituto Ádapo",
    };

  return (
    <MobileNavProvider>
      <HeaderSlotProvider>
        <div className="min-h-screen flex bg-[var(--bg-primary)]">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-[var(--color-primary)] focus:px-4 focus:py-2 focus:text-xs focus:font-bold focus:text-white"
        >
          Pular para o conteúdo principal
        </a>

        <Sidebar role={profile.role} activeEdition={activeEdition} />

        <div className="flex-1 flex flex-col min-w-0">
          <Topbar title={meta.title} subtitle={meta.subtitle} profile={profile} />
          <main
            id="main-content"
            className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full"
          >
            {children}
          </main>
        </div>
      </div>
      </HeaderSlotProvider>
    </MobileNavProvider>
  );
}
