"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ChevronDown,
  ExternalLink,
  LogOut,
  Menu,
  Palette,
  ShieldCheck,
} from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";
import { useTheme } from "./ThemeProvider";
import { useMobileNav } from "./MobileNavContext";
import { useHeaderSlots } from "./HeaderSlotContext";

interface TopbarProps {
  title: string;
  subtitle?: string;
  profile: {
    nome: string;
    role: string;
  };
}

export function Topbar({ title, subtitle, profile }: TopbarProps) {
  const { toggleMobileNav } = useMobileNav();
  const { setActionsContainer, setSubtitleContainer } = useHeaderSlots();
  const { palette, bgStyle, setPalette, setBgStyle } = useTheme();
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowProfileMenu(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const isAdmin = profile.role === "admin";
  const roleLabel = isAdmin ? "Administrador" : "Voluntário";

  return (
    <header className="elo-topbar min-h-[60px] sm:min-h-[64px] py-2.5 px-3 sm:px-6 border-b border-[var(--border-default)] bg-[var(--bg-elevated)] flex flex-wrap sm:flex-nowrap items-center justify-between gap-x-2 gap-y-2 sm:gap-4 sticky top-0 z-30 shadow-xs backdrop-blur-md">
      <div className="order-1 flex items-center gap-2 sm:gap-3.5 min-w-0 flex-1">
        <button
          type="button"
          onClick={toggleMobileNav}
          className="md:hidden p-2 -ml-1 rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer shrink-0 min-h-[44px] min-w-[44px] flex items-center justify-center"
          aria-label="Abrir menu de navegação lateral"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="min-w-0 flex-1 flex flex-col justify-center">
          <h1 className="font-display font-bold text-base md:text-lg text-[var(--text-primary)] leading-tight sm:truncate">
            {title}
          </h1>
          <div
            ref={setSubtitleContainer}
            className="peer text-[11px] sm:text-xs text-[var(--text-secondary)] leading-snug sm:leading-tight sm:truncate mt-0.5 empty:hidden"
          />
          {subtitle && (
            <p className="peer-[:not(:empty)]:hidden text-[11px] sm:text-xs text-[var(--text-muted)] leading-snug sm:leading-tight sm:truncate mt-0.5 hidden md:block">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      <div
        ref={setActionsContainer}
        className="order-3 sm:order-2 w-full sm:w-auto flex flex-wrap sm:flex-nowrap items-center justify-end gap-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-[var(--border-default)] empty:hidden shrink-0"
      />

      <div className="order-2 sm:order-3 flex items-center gap-2 shrink-0">
        <Link
          href="/"
          title="Portal Público"
          aria-label="Abrir Portal Público"
          className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[var(--bg-secondary)] hover:bg-[var(--color-primary-soft)] text-[var(--text-secondary)] hover:text-[var(--color-primary)] border border-[var(--border-default)] transition-colors"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          <span className="hidden lg:inline">Portal Público</span>
        </Link>

        {/* Menu de Perfil e Tema Consolidado estilo ELO */}
        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setShowProfileMenu((prev) => !prev)}
            className="flex items-center gap-2 p-1.5 sm:pl-1.5 rounded-xl hover:bg-[var(--bg-secondary)] transition-colors cursor-pointer border border-[var(--border-default)] min-h-[44px] min-w-[44px] justify-center"
            title={`Perfil: ${profile.nome}`}
            aria-label={`Menu do perfil de ${profile.nome}`}
          >
            <div className="w-7 h-7 rounded-xl bg-[var(--color-primary)] text-white font-bold flex items-center justify-center text-xs shrink-0 shadow-xs">
              {profile.nome.charAt(0).toUpperCase() || "A"}
            </div>
            <div className="hidden lg:flex flex-col text-left min-w-0 pr-1">
              <span className="text-xs font-semibold text-[var(--text-primary)] truncate max-w-[120px] leading-tight">
                {profile.nome.split(" ")[0]}
              </span>
              <span className="text-[10px] text-[var(--text-muted)] truncate max-w-[120px] leading-tight">
                {roleLabel}
              </span>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0 hidden sm:block mr-1" />
          </button>

          {showProfileMenu && (
            <div className="absolute right-0 mt-2 w-72 max-w-[calc(100vw-24px)] rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-default)] shadow-2xl p-3.5 z-50 space-y-3 card-contrast">
              <div className="flex items-center gap-3 pb-3 border-b border-[var(--border-default)]">
                <div className="w-10 h-10 rounded-xl bg-[var(--color-primary)] text-white font-bold flex items-center justify-center text-sm shrink-0 shadow-xs">
                  {profile.nome.charAt(0).toUpperCase() || "A"}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-display font-bold text-xs text-[var(--text-primary)] truncate">
                    {profile.nome}
                  </p>
                  <span className="inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--color-primary-soft)] text-[var(--color-primary)]">
                    {roleLabel}
                  </span>
                </div>
              </div>

              {/* Tema e Fundo Imersivo ELO */}
              <div className="space-y-2.5 text-xs">
                <div className="flex items-center justify-between px-1">
                  <span className="text-[var(--text-secondary)] font-medium">
                    Modo Claro / Escuro
                  </span>
                  <ThemeToggle />
                </div>

                <div className="flex items-center justify-between px-1 gap-2">
                  <span className="text-[var(--text-secondary)] font-medium">
                    Estilo de Fundo
                  </span>
                  <div className="inline-flex rounded-xl border border-[var(--border-default)] p-0.5 bg-[var(--bg-secondary)]">
                    {(["imersivo", "sutil"] as const).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setBgStyle(mode)}
                        className={`px-2 py-1 rounded-xl text-[11px] font-semibold capitalize cursor-pointer ${
                          bgStyle === mode
                            ? "bg-[var(--bg-elevated)] text-[var(--color-primary)] shadow-2xs"
                            : "text-[var(--text-muted)]"
                        }`}
                      >
                        {mode}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between px-1 gap-2">
                  <span className="text-[var(--text-secondary)] font-medium flex items-center gap-1">
                    <Palette className="w-3.5 h-3.5" />
                    Paleta
                  </span>
                  <div className="flex items-center gap-1.5">
                    {(
                      [
                        { id: "laranja", hex: "#F2632D", label: "Laranja Ádapo" },
                        { id: "vermelho", hex: "#C82323", label: "Vermelho Natal" },
                        { id: "verde", hex: "#1C9C82", label: "Verde Sustentável" },
                      ] as const
                    ).map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setPalette(p.id)}
                        title={p.label}
                        aria-label={p.label}
                        className={`w-6 h-6 rounded-full cursor-pointer transition-transform ${
                          palette === p.id
                            ? "ring-2 ring-offset-2 ring-[var(--text-primary)] scale-110"
                            : "opacity-80 hover:opacity-100"
                        }`}
                        style={{ backgroundColor: p.hex }}
                      />
                    ))}
                  </div>
                </div>

                {isAdmin && (
                  <Link
                    href="/app/admin"
                    onClick={() => setShowProfileMenu(false)}
                    className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs text-[var(--text-primary)] hover:bg-[var(--bg-secondary)] font-medium min-h-[44px]"
                  >
                    <ShieldCheck className="w-4 h-4 text-[var(--color-primary)] shrink-0" />
                    <span>Configurações & Equipe</span>
                  </Link>
                )}
              </div>

              <div className="pt-2 border-t border-[var(--border-default)]">
                <form action="/auth/signout" method="post">
                  <button
                    type="submit"
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-[var(--color-danger)] hover:bg-[var(--color-danger-soft)] transition-colors cursor-pointer min-h-[44px]"
                  >
                    <LogOut className="w-4 h-4 shrink-0" />
                    <span>Sair do Sistema</span>
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
