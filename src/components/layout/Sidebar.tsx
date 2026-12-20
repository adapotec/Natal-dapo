"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Boxes,
  Clock,
  ExternalLink,
  Gift,
  HelpCircle,
  LayoutDashboard,
  Pin,
  PinOff,
  QrCode,
  Settings,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { useMobileNav } from "@/components/layout/MobileNavContext";

interface SidebarItem {
  name: string;
  href: string;
  icon: LucideIcon;
  color: string;
  adminOnly?: boolean;
}

const NAV_ITEMS: SidebarItem[] = [
  {
    name: "Painel Inicial",
    href: "/app/dashboard",
    icon: LayoutDashboard,
    color: "#F2632D",
  },
  {
    name: "Famílias & Contato",
    href: "/app/beneficiarios",
    icon: Users,
    color: "#93368F",
  },
  {
    name: "Entrega de cestas",
    href: "/app/entrega",
    icon: QrCode,
    color: "#1C9C82",
    adminOnly: true,
  },
  {
    name: "Lista de Espera",
    href: "/app/espera",
    icon: Clock,
    color: "#D97706",
  },
  {
    name: "Estoque",
    href: "/app/estoque",
    icon: Boxes,
    color: "#8B4A2E",
    adminOnly: true,
  },
  {
    name: "Configurações",
    href: "/app/admin",
    icon: Settings,
    color: "#0284C7",
    adminOnly: true,
  },
];

export function Sidebar({
  role,
  activeEdition,
}: {
  role: string;
  activeEdition: { ano: number; titulo: string } | null;
}) {
  const pathname = usePathname();
  const { isMobileOpen, closeMobileNav } = useMobileNav();
  const [showInfoPopover, setShowInfoPopover] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isPinned, setIsPinned] = useState(false);

  const isExpanded = isPinned || isHovered;
  const isAdmin = role === "admin";
  const items = NAV_ITEMS.filter((i) => !i.adminOnly || isAdmin);

  const renderLinks = (expandedMode: boolean, isMobile: boolean) => (
    <nav aria-label="Menu principal" className="space-y-1">
      {items.map((item) => {
        const Icon = item.icon;
        const isActive = pathname.startsWith(item.href);

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => isMobile && closeMobileNav()}
            title={!expandedMode ? item.name : undefined}
            className={`flex items-center rounded-xl text-[13px] font-medium transition-all group relative cursor-pointer min-h-[44px] ${
              !expandedMode
                ? "justify-center h-11 w-11 mx-auto"
                : "gap-3 px-3 py-2.5"
            } ${
              isActive
                ? "bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-semibold shadow-2xs"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            {isActive && expandedMode && (
              <span
                className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full"
                style={{ backgroundColor: item.color }}
              />
            )}
            <Icon
              className={`w-5 h-5 shrink-0 transition-transform duration-200 group-hover:scale-110 ${
                isActive
                  ? "text-[var(--color-primary)]"
                  : "text-[var(--text-muted)] group-hover:text-[var(--text-primary)]"
              }`}
              style={{ color: isActive ? item.color : undefined }}
            />
            {expandedMode && <span className="truncate">{item.name}</span>}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <>
      {/* Sidebar Desktop Retrátil Estilo ELO */}
      <aside
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => {
          setIsHovered(false);
          setShowInfoPopover(false);
        }}
        className={`hidden md:flex bg-[var(--bg-sidebar)] border-r border-[var(--border-default)] flex-col h-screen sticky top-0 z-40 shrink-0 select-none transition-all duration-300 ease-in-out ${
          isExpanded ? "w-64 shadow-2xl" : "w-[72px] shadow-xs"
        }`}
        aria-label="Menu de Navegação Principal"
      >
        <div className="p-3 border-b border-[var(--border-default)] relative shrink-0 bg-[var(--bg-sidebar)] z-20">
          <div className="flex items-center min-h-[48px]">
            <Link
              href="/app/dashboard"
              className={`flex items-center gap-3 w-full transition-all ${
                !isExpanded ? "justify-center px-0" : "px-1 min-w-0"
              }`}
              title="Ir para o Painel Inicial"
            >
              <div className="relative shrink-0 flex items-center justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/logo/logo-adapo-natal.png"
                  alt="Instituto Àdapo Natal"
                  className="h-9 w-auto object-contain shrink-0 transition-transform duration-200 hover:scale-105"
                />
              </div>

              {isExpanded && (
                <div className="flex flex-col min-w-0 flex-1 overflow-hidden">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="font-display font-bold text-sm leading-tight text-[var(--text-primary)] truncate">
                      Natal Àdapo
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setShowInfoPopover((prev) => !prev);
                      }}
                      className="w-4 h-4 rounded-full bg-[var(--bg-secondary)] border border-[var(--border-strong)] text-[var(--text-secondary)] hover:text-[var(--color-primary)] hover:border-[var(--color-primary)] flex items-center justify-center text-[10px] font-bold transition-colors shrink-0 cursor-pointer"
                      title="Sobre o Natal Solidário Àdapo"
                      aria-label="Sobre o Sistema"
                    >
                      ?
                    </button>
                  </div>
                  <span className="text-[11px] font-semibold text-[var(--color-primary)] truncate leading-tight">
                    Edição {activeEdition ? activeEdition.ano : "2026"}
                  </span>
                </div>
              )}
            </Link>
          </div>

          {showInfoPopover && isExpanded && (
            <div className="absolute top-16 left-3 right-3 z-50 p-4 rounded-xl bg-[#2B2118] text-[#F3EDE4] shadow-2xl border border-[var(--border-strong)] text-xs">
              <div className="flex items-start justify-between gap-2 mb-2">
                <span className="font-bold text-[var(--raw-amarelo)] text-[11px] uppercase tracking-wider flex items-center gap-1">
                  <HelpCircle className="w-3.5 h-3.5" />
                  Natal Solidário Àdapo
                </span>
                <button
                  type="button"
                  onClick={() => setShowInfoPopover(false)}
                  className="text-gray-400 hover:text-white p-0.5 rounded cursor-pointer"
                  aria-label="Fechar"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-[11px] leading-relaxed opacity-95">
                Módulo de gestão de estoque natalino, contato no WhatsApp,
                senhas C/B e entregas no Dia D.
              </p>
            </div>
          )}
        </div>

        <div className="flex-1 overflow-y-auto overflow-x-hidden p-2 space-y-1 custom-scrollbar">
          {renderLinks(isExpanded, false)}
        </div>

        <div className="p-2.5 border-t border-[var(--border-default)] bg-[var(--bg-sidebar)] shrink-0 z-20 space-y-1.5">
          {isExpanded && (
            <div className="px-2.5 py-2 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-default)] flex items-center justify-between gap-2 text-[11px]">
              <span className="flex items-center gap-1.5 font-semibold text-[var(--text-primary)] truncate">
                <Gift className="w-3.5 h-3.5 text-[var(--color-primary)] shrink-0" />
                {activeEdition ? activeEdition.titulo : "Campanha"}
              </span>
            </div>
          )}

          <div
            className={`flex items-center ${
              !isExpanded ? "justify-center" : "justify-between px-2 py-1"
            }`}
          >
            {isExpanded && (
              <span className="text-[11px] font-medium text-[var(--text-muted)]">
                Navegação
              </span>
            )}
            <button
              type="button"
              onClick={() => setIsPinned((prev) => !prev)}
              className={`px-2.5 py-1.5 rounded-xl text-xs transition-colors cursor-pointer flex items-center gap-1.5 font-semibold ${
                isPinned
                  ? "text-[var(--color-primary)] bg-[var(--color-primary-soft)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)]"
              }`}
              title={isPinned ? "Desafixar menu" : "Fixar menu aberto"}
              aria-label={isPinned ? "Desafixar menu" : "Fixar menu"}
            >
              {isPinned ? (
                <PinOff className="w-3.5 h-3.5" />
              ) : (
                <Pin className="w-3.5 h-3.5" />
              )}
              {isExpanded && (
                <span className="text-[11px]">
                  {isPinned ? "Menu Fixado" : "Fixar Menu"}
                </span>
              )}
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer Deslizante Estilo ELO */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={closeMobileNav}
            aria-hidden="true"
          />

          <div className="fixed inset-y-0 left-0 h-[100dvh] w-72 max-w-[85vw] bg-[var(--bg-sidebar)] border-r border-[var(--border-default)] shadow-2xl flex flex-col z-50 card-contrast select-none">
            <div className="p-4 border-b border-[var(--border-default)] flex items-center justify-between shrink-0">
              <Link
                href="/app/dashboard"
                onClick={closeMobileNav}
                className="flex items-center gap-2.5 min-w-0"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/logo/logo-adapo-natal.png"
                  alt="Instituto Àdapo Natal"
                  className="h-8 w-auto object-contain shrink-0"
                />
                <div className="min-w-0">
                  <p className="font-display font-bold text-sm text-[var(--text-primary)] truncate">
                    Natal Àdapo
                  </p>
                  <p className="text-[10px] font-semibold text-[var(--color-primary)] truncate">
                    Edição {activeEdition ? activeEdition.ano : "2026"}
                  </p>
                </div>
              </Link>

              <button
                type="button"
                onClick={closeMobileNav}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] cursor-pointer"
                aria-label="Fechar menu de navegação"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-2 custom-scrollbar">
              {renderLinks(true, true)}

              <div className="pt-3 border-t border-[var(--border-default)]">
                <Link
                  href="/"
                  onClick={closeMobileNav}
                  className="flex min-h-[44px] items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold bg-[var(--bg-secondary)] text-[var(--text-primary)]"
                >
                  <span>Portal Público</span>
                  <ExternalLink className="w-4 h-4 text-[var(--color-primary)]" />
                </Link>
              </div>
            </div>

            <div className="p-3 border-t border-[var(--border-default)] text-center text-[11px] text-[var(--text-muted)] font-medium shrink-0">
              &copy; {new Date().getFullYear()} Instituto Ádapo
            </div>
          </div>
        </div>
      )}
    </>
  );
}
