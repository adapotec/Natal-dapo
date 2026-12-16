"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Baby,
  Camera,
  Gift,
  HeartHandshake,
  History,
  MapPin,
  MessageCircle,
  Package,
  Sparkles,
  Star,
  Users,
} from "lucide-react";
import { CopyPixButton } from "@/components/public/CopyPixButton";
import type { PortalPhotosMap } from "@/lib/media/portalPhotos";
import type { Tables } from "@/types/database.types";

type PortalResumo = Tables<"portal_resumo_edicoes">;

interface StorySlot {
  id: string;
  src: string | null;
  fileHint: string;
  tag: string;
  title: string;
  caption: string;
  aspectClass: string;
  colSpanClass: string;
  objectPositionClass: string;
  parallaxOffset: boolean;
}

function ProgressMeter({
  value,
  max,
  fillClass,
}: {
  value: number;
  max: number;
  fillClass: string;
}) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div className="mt-3">
      <div className="flex items-center justify-between text-xs text-[#6B6055] mb-1.5">
        <span>Progresso</span>
        <span className="font-bold text-[#2B2118] tabular-nums">{pct}%</span>
      </div>
      <div className="h-2.5 w-full rounded-full bg-[#F5F1EA] overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-500 ${fillClass}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export function PortalImmersiveClient({
  ativa,
  encerradas,
  isLoggedIn,
  photos,
}: {
  ativa: PortalResumo | null;
  encerradas: PortalResumo[];
  isLoggedIn: boolean;
  photos: PortalPhotosMap;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const galleryRef = useRef<HTMLDivElement>(null);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let rafId = 0;

    const updateParallax = () => {
      rafId = 0;
      const y = window.scrollY;
      setScrolled(y > 28);

      if (mediaQuery.matches) {
        rootRef.current?.style.setProperty("--hero-scroll", "0");
        galleryRef.current?.style.setProperty("--gallery-shift", "0");
        return;
      }

      const clampedHero = Math.min(Math.max(y, 0), 820);
      rootRef.current?.style.setProperty("--hero-scroll", String(clampedHero));

      if (galleryRef.current) {
        const rect = galleryRef.current.getBoundingClientRect();
        const vh = window.innerHeight || 800;
        const progress = Math.max(-1, Math.min(1, (vh * 0.5 - rect.top) / vh));
        galleryRef.current.style.setProperty(
          "--gallery-shift",
          progress.toFixed(4)
        );
      }
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateParallax);
      }
    };

    updateParallax();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const anoAtivo = ativa?.ano ?? 2026;
  const cestasArrecadadas = ativa?.cestas_arrecadadas ?? 0;
  const cestasEntregues = ativa?.cestas_entregues ?? 0;
  const metaCestas = Math.max(cestasArrecadadas, 200);
  const metaPct = Math.min(100, Math.round((cestasArrecadadas / metaCestas) * 100));

  const storySlots: StorySlot[] = [
    {
      id: "momento-1",
      src: photos.momento1,
      fileHint: "public/portal/momento-1.jpg",
      tag: "Acolhimento",
      title: "Presença viva no território",
      caption: "Entrega presencial que fortalece vínculos e garante alimento na mesa.",
      aspectClass: "aspect-[3/4]",
      colSpanClass: "lg:col-span-4",
      objectPositionClass: "object-top",
      parallaxOffset: false,
    },
    {
      id: "momento-2",
      src: photos.momento2,
      fileHint: "public/portal/momento-2.jpg",
      tag: "Cestas Básicas",
      title: "Cestas montadas pela rede",
      caption: "Arrecadação transformada em cestas completas prontas para distribuição.",
      aspectClass: "aspect-[3/4]",
      colSpanClass: "lg:col-span-4",
      objectPositionClass: "object-center",
      parallaxOffset: true,
    },
    {
      id: "momento-4",
      src: photos.momento4,
      fileHint: "public/portal/momento-4.jpg",
      tag: "Dia D",
      title: "Organização com dignidade",
      caption: "Senhas nominais e conferência ágil que respeitam o tempo de cada família.",
      aspectClass: "aspect-[3/4]",
      colSpanClass: "lg:col-span-4",
      objectPositionClass: "object-center",
      parallaxOffset: false,
    },
    {
      id: "momento-3",
      src: photos.momento3,
      fileHint: "public/portal/momento-3.jpg",
      tag: "Equipe em Campo",
      title: "Voluntários que fazem o Natal acontecer",
      caption:
        "Força coletiva e cuidado em cada entrega realizada junto às famílias do Novo Angelim, Vila Sapo e entorno.",
      aspectClass: "aspect-[16/9] lg:aspect-[21/9]",
      colSpanClass: "sm:col-span-2 lg:col-span-12",
      objectPositionClass: "object-[50%_22%]",
      parallaxOffset: false,
    },
  ];

  return (
    <div
      ref={rootRef}
      style={{ "--hero-scroll": "0" } as React.CSSProperties}
      className="min-h-screen flex flex-col bg-[#B91C1C] text-white selection:bg-[#F9C859] selection:text-[#2B2118]"
    >
      <a
        href="#main-content"
        aria-label="Pular para o conteúdo principal"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-[#F9C859] focus:px-4 focus:py-2 focus:text-xs focus:font-bold focus:text-[#2B2118]"
      >
        Pular para o conteúdo principal
      </a>

      {/* Navegação Flutuante sobre o Palco Natalino */}
      <header
        className={`fixed top-0 inset-x-0 z-40 transition-all duration-300 ${
          scrolled
            ? "bg-[#8E1212]/95 backdrop-blur-md border-b border-white/15 shadow-lg"
            : "bg-transparent"
        }`}
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 min-h-[68px] py-2.5 flex items-center justify-between gap-3">
          <Link
            href="/"
            className="flex items-center gap-2.5 min-w-0 group"
            aria-label="Início — Natal Solidário Àdapo"
          >
            <span className="inline-flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl bg-white/95 p-1.5 shadow-sm transition-transform group-hover:scale-105">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logo/logo-adapo-natal.png"
                alt="Instituto Àdapo Natal"
                className="h-full w-auto object-contain"
              />
            </span>
            <div className="min-w-0">
              <p className="font-display text-sm sm:text-base font-extrabold tracking-tight text-white leading-tight sm:truncate">
                Natal Àdapo {anoAtivo}
              </p>
              <p className="text-[11px] text-white/80 font-medium leading-tight">
                Instituto Àdapo
              </p>
            </div>
          </Link>

          <nav
            aria-label="Navegação do Portal"
            className="hidden md:flex items-center gap-6 text-xs font-bold tracking-wide text-white/90"
          >
            <a
              href="#campanha"
              className="hover:text-[#F9C859] transition-colors py-2"
            >
              A Campanha
            </a>
            <a
              href="#momentos"
              className="hover:text-[#F9C859] transition-colors py-2"
            >
              Momentos
            </a>
            <a
              href="#edicoes"
              className="hover:text-[#F9C859] transition-colors py-2"
            >
              Edições
            </a>
          </nav>

          <Link
            href={isLoggedIn ? "/app/dashboard" : "/login"}
            aria-label={
              isLoggedIn ? "Acessar painel operacional" : "Entrar na área da equipe"
            }
            className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-full border border-white/35 bg-white/15 backdrop-blur-xs px-4 sm:px-5 py-2 text-xs sm:text-sm font-bold text-white hover:bg-white hover:text-[#B91C1C] transition-all shadow-xs"
          >
            <span>{isLoggedIn ? "Acessar Painel" : "Área da Equipe"}</span>
            <ArrowRight className="h-4 w-4 shrink-0" />
          </Link>
        </div>
      </header>

      <main id="main-content" className="flex-1">
        {/* CAMADA 1: HERO IMERSIVO EM VERMELHO NATALINO + TIPOGRAFIA GIGANTE + PARALLAX */}
        <section
          aria-label="Destaque da campanha Natal Solidário Àdapo"
          className="relative overflow-hidden bg-gradient-to-b from-[#D22323] via-[#B91C1C] to-[#7A1111] pt-24 sm:pt-28 pb-20 sm:pb-24"
        >
          {/* Halo luminoso natalino e estrelas sutis (sem neon/blur excessivo) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(circle at 50% 48%, rgba(249, 200, 89, 0.20) 0%, rgba(200, 35, 35, 0) 56%)",
            }}
          />
          <Star
            aria-hidden="true"
            className="pointer-events-none hidden sm:block absolute left-[12%] top-28 h-5 w-5 text-[#F9C859]/55"
          />
          <Star
            aria-hidden="true"
            className="pointer-events-none hidden sm:block absolute right-[15%] top-32 h-7 w-7 text-white/30"
          />
          <Sparkles
            aria-hidden="true"
            className="pointer-events-none hidden md:block absolute left-[24%] bottom-24 h-6 w-6 text-[#F9C859]/45"
          />

          <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            {/* Eyebrow institucional */}
            <div className="flex justify-center">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-1.5 text-xs sm:text-sm font-bold text-white shadow-xs">
                <HeartHandshake className="h-3.5 w-3.5 text-[#F9C859]" />
                {ativa ? ativa.titulo : `Natal Solidário Àdapo ${anoAtivo}`} • Dando linha pra sonhar
              </span>
            </div>

            {/* Palco em Camadas: Tipografia Gigante Atrás + Imagem Central Parallax na Frente */}
            <div className="relative mt-6 sm:mt-8 flex flex-col items-center justify-center min-h-[340px] sm:min-h-[460px] lg:min-h-[530px]">
              {/* Camada Traseira (Tipografia Monumental com Parallax mais lento) */}
              <div
                aria-hidden="true"
                className="pointer-events-none select-none w-full text-center z-10 will-change-transform"
                style={{
                  transform:
                    "translate3d(0, calc(var(--hero-scroll, 0) * 0.22px), 0)",
                }}
              >
                <p
                  className="font-display font-extrabold uppercase tracking-[-0.045em] text-white/95 leading-[0.86]"
                  style={{ fontSize: "clamp(3.3rem, 13vw, 10.5rem)" }}
                >
                  NATAL <span className="text-[#F9C859]">ÀDAPO</span>
                </p>
                <p
                  className="font-display font-extrabold uppercase tracking-[0.22em] text-white/25 leading-none mt-2"
                  style={{ fontSize: "clamp(1.2rem, 4vw, 3.25rem)" }}
                >
                  EDIÇÃO SOLIDÁRIA {anoAtivo}
                </p>
              </div>

              {/* H1 Semântico Acessível */}
              <h1 className="sr-only">
                Natal Solidário Àdapo {anoAtivo} — Campanha comunitária do Instituto Àdapo
              </h1>

              {/* Ponteiro Editorial Esquerdo (Desktop lg+) */}
              <div className="hidden lg:flex items-center gap-3 absolute left-0 xl:left-4 top-[48%] z-30">
                <div className="max-w-[190px] text-left">
                  <div className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-white/15 border border-white/25 text-[#F9C859] mb-1.5">
                    <Package className="h-4 w-4" />
                  </div>
                  <p className="text-sm font-extrabold text-white leading-tight">
                    1 Cesta Básica
                  </p>
                  <p className="text-xs text-white/85">
                    Valor unitário de R$ 37,00
                  </p>
                </div>
                <div className="flex items-center">
                  <span className="w-16 xl:w-24 h-px bg-white/45" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[#F9C859] ring-4 ring-white/20" />
                </div>
              </div>

              {/* Ponteiro Editorial Direito (Desktop lg+) */}
              <div className="hidden lg:flex items-center gap-3 absolute right-0 xl:right-4 top-[42%] z-30">
                <div className="flex items-center">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#1C9C82] ring-4 ring-white/25" />
                  <span className="w-16 xl:w-24 h-px bg-white/45" />
                </div>
                <div className="max-w-[195px] text-right">
                  <div className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#1C9C82] border border-white/30 text-white mb-1.5 ml-auto">
                    <MapPin className="h-4 w-4" />
                  </div>
                  <p className="text-sm font-extrabold text-white leading-tight">
                    Meta: 200 Cestas
                  </p>
                  <p className="text-xs text-white/85">
                    Novo Angelim, Vila Sapo e entorno
                  </p>
                </div>
              </div>

              {/* Camada Frontal (Imagem Real Hero com Parallax Reverso Suave) */}
              <div
                className="relative z-20 -mt-10 sm:-mt-20 lg:-mt-28 flex flex-col items-center will-change-transform"
                style={{
                  transform:
                    "translate3d(0, calc(var(--hero-scroll, 0) * -0.09px), 0)",
                }}
              >
                {photos.hero ? (
                  <div className="relative mx-auto flex justify-center">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photos.hero}
                      alt={`Natal Solidário Àdapo ${anoAtivo}`}
                      className="h-[330px] sm:h-[420px] lg:h-[480px] w-auto object-contain drop-shadow-[0_28px_48px_rgba(43,33,24,0.48)]"
                    />
                  </div>
                ) : (
                  <div className="relative mx-auto w-[280px] sm:w-[360px] lg:w-[410px] rounded-2xl border border-white/30 bg-gradient-to-b from-white/18 to-white/5 backdrop-blur-xs p-6 sm:p-8 text-center shadow-2xl">
                    <div className="mx-auto flex h-36 w-36 sm:h-44 sm:w-44 items-center justify-center rounded-full bg-white/95 p-5 shadow-xl">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/logo/logo-adapo-natal.png"
                        alt="Emblema Natal Solidário Àdapo"
                        className="h-full w-auto object-contain"
                      />
                    </div>
                    <p className="mt-4 text-xs font-bold uppercase tracking-wider text-[#F9C859] inline-flex items-center gap-1.5">
                      <Camera className="h-3.5 w-3.5" />
                      Espaço preparado para foto principal
                    </p>
                    <p className="mt-1 text-[11px] text-white/85 font-mono-data">
                      public/portal/hero.png
                    </p>
                  </div>
                )}
              </div>

              {/* Resumo rápido mobile (substitui os ponteiros laterais em < lg) */}
              <div className="mt-6 grid grid-cols-2 gap-2.5 w-full max-w-md lg:hidden relative z-30">
                <div className="rounded-2xl border border-white/25 bg-white/12 px-3.5 py-2.5 text-left">
                  <p className="text-[11px] font-bold text-[#F9C859] uppercase">
                    Cesta Básica
                  </p>
                  <p className="font-display text-lg font-extrabold text-white tabular-nums">
                    R$ 37,00
                  </p>
                </div>
                <div className="rounded-2xl border border-white/25 bg-[#1C9C82]/90 px-3.5 py-2.5 text-left">
                  <p className="text-[11px] font-bold text-white/90 uppercase">
                    Meta {anoAtivo}
                  </p>
                  <p className="font-display text-lg font-extrabold text-white tabular-nums">
                    200 Cestas
                  </p>
                </div>
              </div>
            </div>

            {/* Cartão Flutuante Verde Pine estilo Placar ao Vivo (canto inferior direito no Hero) */}
            {ativa && (
              <div className="mt-6 lg:mt-0 lg:absolute lg:right-8 lg:bottom-2 z-30 mx-auto max-w-xs lg:w-64 rounded-2xl border border-white/30 bg-gradient-to-br from-[#1C9C82] to-[#116957] p-5 text-white shadow-2xl">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-white/85">
                    Arrecadação Ao Vivo
                  </span>
                  <span className="h-2.5 w-2.5 rounded-full bg-[#F9C859] animate-pulse" />
                </div>
                <p
                  className="mt-1 font-display font-extrabold tracking-tight tabular-nums leading-none"
                  style={{ fontSize: "clamp(2.25rem, 4vw, 3rem)" }}
                >
                  {cestasArrecadadas}
                </p>
                <p className="mt-1 text-xs text-white/90 font-medium">
                  cestas garantidas • {metaPct}% da meta de {metaCestas}
                </p>
                <div className="mt-3 pt-3 border-t border-white/20 flex items-center justify-between text-xs">
                  <span className="text-white/85">Famílias atendidas</span>
                  <strong className="font-display text-sm tabular-nums">
                    {ativa.familias_atendidas}
                  </strong>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* CAMADA 2: FOLHA CREME CURVA SOBREPOSTA AO PALCO VERMELHO */}
        <div className="relative z-30 -mt-10 rounded-t-[32px] sm:rounded-t-[48px] bg-[#FDFBF8] text-[#2B2118] shadow-[0_-16px_40px_rgba(43,33,24,0.18)]">
          {/* Pill Central na Dobra (Inspirada no botão central da referência) */}
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() =>
                document.getElementById("doar")?.scrollIntoView({ behavior: "smooth" })
              }
              className="-translate-y-1/2 inline-flex min-h-[44px] items-center gap-2.5 rounded-full border-4 border-[#FDFBF8] bg-[#C82323] px-6 py-2 text-xs sm:text-sm font-extrabold text-white shadow-lg hover:bg-[#A41818] transition-all cursor-pointer"
            >
              <Sparkles className="h-4 w-4 text-[#F9C859]" />
              <span>Apoiar com Cesta Básica • R$ 37,00</span>
            </button>
          </div>

          {/* SEÇÃO A CAMPANHA: MANIFESTO + PLACAR EM TEMPO REAL */}
          <section
            id="campanha"
            className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-14"
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end border-b border-[#E8E1D6] pb-10">
              <div className="lg:col-span-7">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FEE2E2] px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider text-[#C82323]">
                  Objetivo da Campanha
                </span>
                <h2
                  className="mt-4 font-display font-extrabold tracking-tight leading-[1.08] text-[#2B2118]"
                  style={{ fontSize: "clamp(1.85rem, 3.6vw, 3rem)" }}
                >
                  Durante todo o ano fortalecemos crianças e jovens.{" "}
                  <span className="text-[#C82323]">
                    Agora é hora de abraçar a família inteira.
                  </span>
                </h2>
              </div>

              <div className="lg:col-span-5">
                <p className="text-sm sm:text-base text-[#6B6055] leading-relaxed">
                  Promovemos uma rede comunitária de enfrentamento à insegurança alimentar
                  e fortalecimento de vínculos no <strong className="text-[#2B2118]">Novo Angelim, Vila Sapo e entorno</strong>,
                  somando parceiros para levar cestas básicas e brinquedos às famílias acompanhadas.
                </p>
              </div>
            </div>

            {/* Placar Real Conectado ao Supabase */}
            {ativa ? (
              <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                <div className="rounded-2xl border border-[#E8E1D6] bg-white p-6 shadow-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#6B6055]">
                      Cestas Básicas
                    </span>
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#DCF3EC] text-[#1C9C82]">
                      <Package className="h-5 w-5" />
                    </span>
                  </div>
                  <div className="mt-4 flex items-baseline gap-2">
                    <span className="font-display text-3xl sm:text-4xl font-extrabold tabular-nums text-[#1C9C82]">
                      {cestasEntregues}
                    </span>
                    <span className="text-xs text-[#6B6055] tabular-nums">
                      entregues de {cestasArrecadadas} arrecadadas
                    </span>
                  </div>
                  <ProgressMeter
                    value={cestasEntregues}
                    max={cestasArrecadadas}
                    fillClass="bg-[#1C9C82]"
                  />
                </div>

                <div className="rounded-2xl border border-[#E8E1D6] bg-white p-6 shadow-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#6B6055]">
                      Brinquedos
                    </span>
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FEE2E2] text-[#C82323]">
                      <Gift className="h-5 w-5" />
                    </span>
                  </div>
                  <div className="mt-4 flex items-baseline gap-2">
                    <span className="font-display text-3xl sm:text-4xl font-extrabold tabular-nums text-[#C82323]">
                      {ativa.brinquedos_entregues}
                    </span>
                    <span className="text-xs text-[#6B6055] tabular-nums">
                      de {ativa.brinquedos_arrecadados} arrecadados
                    </span>
                  </div>
                  <ProgressMeter
                    value={ativa.brinquedos_entregues}
                    max={ativa.brinquedos_arrecadados}
                    fillClass="bg-[#C82323]"
                  />
                </div>

                <div className="rounded-2xl border border-[#E8E1D6] bg-white p-6 shadow-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#6B6055]">
                      Famílias Atendidas
                    </span>
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FDF3DA] text-[#8B4A2E]">
                      <Users className="h-5 w-5" />
                    </span>
                  </div>
                  <p className="mt-4 font-display text-3xl sm:text-4xl font-extrabold tabular-nums text-[#2B2118]">
                    {ativa.familias_atendidas}
                  </p>
                  <p className="mt-2 text-xs text-[#6B6055]">
                    Com entrega confirmada nesta edição
                  </p>
                </div>

                <div className="rounded-2xl border border-[#E8E1D6] bg-white p-6 shadow-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#6B6055]">
                      Crianças Presenteadas
                    </span>
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#DCF3EC] text-[#1C9C82]">
                      <Baby className="h-5 w-5" />
                    </span>
                  </div>
                  <p className="mt-4 font-display text-3xl sm:text-4xl font-extrabold tabular-nums text-[#2B2118]">
                    {ativa.criancas_atendidas}
                  </p>
                  <p className="mt-2 text-xs text-[#6B6055]">
                    Faixas etárias 0–5, 6–10 e 11–17 anos
                  </p>
                </div>
              </div>
            ) : (
              <div className="mt-8 rounded-2xl border border-[#E8E1D6] bg-white p-6 text-sm text-[#6B6055]">
                Nenhuma edição ativa no momento. Confira abaixo os registros das edições anteriores.
              </div>
            )}
          </section>

          {/* SEÇÃO MOMENTOS REAIS COM PARALLAX ESCALONADO */}
          <section
            id="momentos"
            ref={galleryRef}
            style={{ "--gallery-shift": "0" } as React.CSSProperties}
            className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16 border-t border-[#E8E1D6]"
          >
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DCF3EC] px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider text-[#1C9C82]">
                  <Camera className="h-3.5 w-3.5" />
                  Comunidade em Movimento
                </span>
                <h2
                  className="mt-3 font-display font-extrabold tracking-tight text-[#2B2118]"
                  style={{ fontSize: "clamp(1.75rem, 3.2vw, 2.5rem)" }}
                >
                  Retratos de quem faz o Natal acontecer
                </h2>
              </div>
              <p className="max-w-md text-xs sm:text-sm text-[#6B6055] leading-relaxed">
                Cada doação ganha rosto, nome e abraço nas ações presenciais realizadas pelo
                Instituto Àdapo junto às famílias da comunidade.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-6 items-start">
              {storySlots.map((slot) => (
                <article
                  key={slot.id}
                  className={`group rounded-2xl border border-[#E8E1D6] bg-white overflow-hidden shadow-xs hover:shadow-md transition-shadow lg:will-change-transform ${
                    slot.colSpanClass
                  } ${slot.parallaxOffset ? "lg:mt-8" : ""}`}
                  style={
                    slot.parallaxOffset
                      ? {
                          transform:
                            "translate3d(0, calc(var(--gallery-shift, 0) * -14px), 0)",
                        }
                      : {
                          transform:
                            "translate3d(0, calc(var(--gallery-shift, 0) * 10px), 0)",
                        }
                  }
                >
                  <div className={`relative w-full overflow-hidden bg-[#F5F1EA] ${slot.aspectClass}`}>
                    {slot.src ? (
                      <>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={slot.src}
                          alt={slot.title}
                          className={`h-full w-full object-cover ${slot.objectPositionClass} transition-transform duration-500 group-hover:scale-105`}
                        />
                        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#2B2118]/75 via-[#2B2118]/20 to-transparent" />
                      </>
                    ) : (
                      <div className="h-full w-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#FDEBEB] via-[#F5F1EA] to-[#DCF3EC]/50">
                        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white border border-[#E8E1D6] text-[#C82323] shadow-2xs">
                          <Camera className="h-5 w-5" />
                        </span>
                        <p className="mt-3 text-xs font-bold text-[#2B2118]">
                          Espaço para foto real
                        </p>
                        <p className="mt-1 rounded-xl bg-white/90 px-2.5 py-1 text-[11px] font-mono-data text-[#6B6055] border border-[#E8E1D6]">
                          {slot.fileHint}
                        </p>
                      </div>
                    )}

                    <span className="absolute left-3.5 top-3.5 rounded-full bg-white/95 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[#C82323] shadow-xs">
                      {slot.tag}
                    </span>
                  </div>

                  <div className="p-5">
                    <h3 className="font-display text-base font-extrabold text-[#2B2118]">
                      {slot.title}
                    </h3>
                    <p className="mt-1 text-xs text-[#6B6055] leading-relaxed">
                      {slot.caption}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* SEÇÃO SEJA UM PARCEIRO E DOAÇÕES */}
          <section
            id="doar"
            className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-16"
          >
            <div className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#C82323] via-[#B91C1C] to-[#8E1212] p-6 sm:p-10 lg:p-12 text-white shadow-xl">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#F9C859]/15"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -left-16 -bottom-24 h-64 w-64 rounded-full bg-[#1C9C82]/20"
              />

              <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-6 space-y-4">
                  <span className="inline-flex items-center gap-2 rounded-full bg-white/15 border border-white/25 px-3.5 py-1 text-xs font-bold text-[#F9C859]">
                    <HeartHandshake className="h-3.5 w-3.5" />
                    Seja um Parceiro
                  </span>
                  <h2
                    className="font-display font-extrabold tracking-tight leading-tight text-white"
                    style={{ fontSize: "clamp(1.8rem, 3.4vw, 2.8rem)" }}
                  >
                    Recebemos Doações para Transformar o Natal
                  </h2>
                  <p className="text-sm sm:text-base text-white/90 leading-relaxed max-w-xl">
                    Entre em contato para parceria e firmar o compromisso de responsabilidade
                    social da sua marca, ou contribua diretamente com cestas básicas e brinquedos.
                  </p>

                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <div className="rounded-2xl bg-white/12 border border-white/20 px-4 py-3">
                      <p className="text-[11px] uppercase tracking-wider text-white/80 font-bold">
                        Valor de 1 Cesta Básica
                      </p>
                      <p className="font-display text-2xl font-extrabold text-[#F9C859] tabular-nums">
                        R$ 37,00
                      </p>
                    </div>
                    <div className="rounded-2xl bg-[#1C9C82] border border-white/25 px-4 py-3">
                      <p className="text-[11px] uppercase tracking-wider text-white/90 font-bold">
                        Meta da Edição
                      </p>
                      <p className="font-display text-2xl font-extrabold text-white tabular-nums">
                        200 Cestas
                      </p>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-6">
                  <div className="rounded-2xl bg-[#FDFBF8] text-[#2B2118] p-6 sm:p-7 shadow-xl space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[11px] uppercase tracking-wider text-[#C82323] font-extrabold">
                          Chave Pix Oficial (E-mail)
                        </p>
                        <p className="mt-1 font-mono-data text-base sm:text-lg font-bold text-[#2B2118] break-all">
                          adapoprojeto@gmail.com
                        </p>
                      </div>
                      <CopyPixButton pixKey="adapoprojeto@gmail.com" />
                    </div>

                    <div className="pt-4 border-t border-[#E8E1D6] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <p className="text-[11px] uppercase tracking-wider text-[#6B6055] font-bold">
                          WhatsApp Oficial da Coordenação
                        </p>
                        <p className="mt-0.5 text-base font-extrabold text-[#2B2118] tabular-nums">
                          (98) 98503-8023
                        </p>
                      </div>

                      <a
                        href="https://wa.me/5598985038023?text=Ol%C3%A1!%20Gostaria%20de%20doar%20ou%20ser%20parceiro%20do%20Natal%20Solid%C3%A1rio%20%C3%80dapo%202026."
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="Falar com o Instituto Àdapo no WhatsApp"
                        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#1C9C82] px-5 py-2.5 text-xs sm:text-sm font-bold text-white hover:brightness-105 transition shadow-xs"
                      >
                        <MessageCircle className="h-4 w-4 shrink-0" />
                        Falar no WhatsApp
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* SEÇÃO EDIÇÕES ANTERIORES (LIMPA, SEM NOTAS OPERACIONAIS DE PLANILHA) */}
          <section
            id="edicoes"
            className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-16 pt-4 border-t border-[#E8E1D6]"
          >
            <div className="flex items-center gap-3 mb-7 pt-6">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FEE2E2] text-[#C82323]">
                <History className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#2B2118]">
                  Edições Anteriores
                </h2>
                <p className="text-xs sm:text-sm text-[#6B6055]">
                  Resultados alcançados junto à comunidade em campanhas anteriores
                </p>
              </div>
            </div>

            {encerradas.length === 0 ? (
              <div className="rounded-2xl border border-[#E8E1D6] bg-white p-6 text-sm text-[#6B6055]">
                Nenhum histórico cadastrado ainda.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {encerradas.map((ed) => {
                  const coverPhoto =
                    ed.ano === 2025
                      ? photos.edicao2025
                      : ed.ano === 2024
                      ? photos.edicao2024
                      : null;

                  return (
                    <article
                      key={ed.edicao_id}
                      className="rounded-2xl border border-[#E8E1D6] bg-white overflow-hidden shadow-xs"
                    >
                      {coverPhoto && (
                        <div className="relative h-44 w-full overflow-hidden bg-[#F5F1EA]">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={coverPhoto}
                            alt={ed.titulo}
                            className="h-full w-full object-cover"
                          />
                        </div>
                      )}

                      <div className="p-6">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <span className="inline-flex items-center rounded-full bg-[#FEE2E2] px-3 py-0.5 text-[11px] font-bold text-[#C82323]">
                              Edição {ed.ano}
                            </span>
                            <h3 className="mt-2 font-display text-xl font-extrabold text-[#2B2118]">
                              {ed.titulo}
                            </h3>
                          </div>
                          <span className="inline-flex items-center rounded-full bg-[#F5F1EA] px-3 py-0.5 text-[11px] font-semibold text-[#6B6055]">
                            Encerrada
                          </span>
                        </div>

                        <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
                          <div className="rounded-xl bg-[#FDFBF8] p-3 border border-[#E8E1D6]">
                            <p className="text-[11px] font-semibold text-[#6B6055]">
                              Cestas
                            </p>
                            <p className="mt-1 font-display text-xl font-extrabold tabular-nums text-[#1C9C82]">
                              {ed.cestas_entregues}
                            </p>
                          </div>
                          <div className="rounded-xl bg-[#FDFBF8] p-3 border border-[#E8E1D6]">
                            <p className="text-[11px] font-semibold text-[#6B6055]">
                              Brinquedos
                            </p>
                            <p className="mt-1 font-display text-xl font-extrabold tabular-nums text-[#C82323]">
                              {ed.brinquedos_entregues > 0
                                ? ed.brinquedos_entregues
                                : "—"}
                            </p>
                          </div>
                          <div className="rounded-xl bg-[#FDFBF8] p-3 border border-[#E8E1D6]">
                            <p className="text-[11px] font-semibold text-[#6B6055]">
                              Famílias
                            </p>
                            <p className="mt-1 font-display text-xl font-extrabold tabular-nums text-[#2B2118]">
                              {ed.familias_atendidas}
                            </p>
                          </div>
                          <div className="rounded-xl bg-[#FDFBF8] p-3 border border-[#E8E1D6]">
                            <p className="text-[11px] font-semibold text-[#6B6055]">
                              Crianças
                            </p>
                            <p className="mt-1 font-display text-xl font-extrabold tabular-nums text-[#2B2118]">
                              {ed.criancas_atendidas > 0 ? ed.criancas_atendidas : "—"}
                            </p>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </main>

      <footer className="bg-[#2B2118] text-[#F3EDE4] py-8 border-t border-white/10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white p-1">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logo/logo-adapo-natal.png"
                alt="Instituto Àdapo Natal"
                className="h-full w-auto object-contain"
              />
            </span>
            <p className="font-semibold text-white">
              Natal Solidário Àdapo • Pix: adapoprojeto@gmail.com • WhatsApp: (98) 98503-8023
            </p>
          </div>
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-white/20 px-4 py-2 font-semibold text-white hover:bg-white/10 transition cursor-pointer"
          >
            <span>Voltar ao topo</span>
          </button>
        </div>
      </footer>
    </div>
  );
}
