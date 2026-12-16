"use client";

import { Suspense, useActionState, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Eye,
  EyeOff,
  HeartHandshake,
  Lock,
  Mail,
  MessageCircle,
  ShieldCheck,
} from "lucide-react";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { swissInputClass } from "@/components/ui/Field";
import { loginAction } from "@/app/login/actions";

function LoginFormInner() {
  const searchParams = useSearchParams();
  const statusParam = searchParams.get("status");
  const redirectTo = searchParams.get("redirectTo") ?? "/app/dashboard";

  const [state, formAction, isPending] = useActionState(loginAction, { error: null });
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="w-full max-w-md rounded-2xl border border-white/30 bg-[#FDFBF8] text-[#2B2118] shadow-2xl overflow-hidden card-contrast">
      <div
        aria-hidden="true"
        className="h-1.5 w-full bg-gradient-to-r from-[#C82323] via-[#F9C859] to-[#1C9C82]"
      />

      <div className="p-6 sm:p-8">
        <div className="mb-6">
          <div className="flex items-center justify-between gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo/logo-adapo-natal.png"
              alt="Instituto Àdapo Natal"
              className="h-11 w-auto object-contain"
            />
            <Badge tone="crimson">Área da Equipe</Badge>
          </div>
          <h1 className="mt-5 font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#2B2118]">
            Entrar no Sistema
          </h1>
          <p className="mt-1.5 text-xs sm:text-sm text-[#6B6055] leading-relaxed">
            Acesso exclusivo para voluntários e administradores do Natal Solidário Àdapo.
          </p>
        </div>

        {statusParam === "inativo" && (
          <Alert variant="warning" title="Conta pendente" className="mb-5">
            Sua conta está inativa ou aguardando liberação da coordenação.
          </Alert>
        )}

        {state.error && (
          <Alert variant="error" title="Falha no acesso" className="mb-5">
            {state.error}
          </Alert>
        )}

        <form action={formAction} className="space-y-4">
          <input type="hidden" name="redirectTo" value={redirectTo} />

          <div>
            <label
              htmlFor="email"
              className="mb-1.5 block text-xs font-bold text-[#6B6055]"
            >
              E-mail cadastrado
            </label>
            <div className="relative">
              <Mail
                aria-hidden="true"
                className="h-4 w-4 text-[#7D7466] absolute left-3.5 top-1/2 -translate-y-1/2"
              />
              <input
                id="email"
                name="email"
                type="email"
                required
                autoComplete="email"
                placeholder="voluntario@adapo.org"
                className={`${swissInputClass} pl-10 bg-white border-[#E8E1D6]`}
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-1.5 block text-xs font-bold text-[#6B6055]"
            >
              Senha de acesso
            </label>
            <div className="relative">
              <Lock
                aria-hidden="true"
                className="h-4 w-4 text-[#7D7466] absolute left-3.5 top-1/2 -translate-y-1/2"
              />
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                placeholder="••••••••"
                className={`${swissInputClass} pl-10 pr-12 bg-white border-[#E8E1D6]`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                className="absolute right-1 top-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-xl text-[#6B6055] hover:bg-[#F5F1EA] hover:text-[#2B2118] cursor-pointer transition"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            disabled={isPending}
            className="w-full mt-2"
          >
            {isPending ? "Validando acesso..." : "Acessar Painel"}
          </Button>
        </form>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-[#E8E1D6] pt-4 text-xs text-[#6B6055]">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#1C9C82]" />
            <span>Acesso protegido • Equipe Àdapo</span>
          </span>
          <a
            href="https://wa.me/5598985038023?text=Ol%C3%A1!%20Preciso%20de%20ajuda%20com%20meu%20acesso%20ao%20sistema%20do%20Natal%20Solid%C3%A1rio%20%C3%80dapo."
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center gap-1 font-bold text-[#1C9C82] hover:underline"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            Solicitar liberação
          </a>
        </div>
      </div>
    </div>
  );
}

export function LoginClient({ bgPhotoSrc }: { bgPhotoSrc: string | null }) {
  return (
    <div className="relative min-h-screen flex flex-col justify-between overflow-hidden bg-gradient-to-br from-[#C82323] via-[#B91C1C] to-[#7A1111] text-white">
      {/* Foto real sutil ao fundo quando existir em public/portal/ */}
      {bgPhotoSrc && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={bgPhotoSrc}
            alt=""
            className="h-full w-full object-cover opacity-20 mix-blend-luminosity"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#B91C1C]/75 via-[#B91C1C]/65 to-[#7A1111]/90" />
        </div>
      )}

      {/* Tipografia decorativa de palco atrás do formulário */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-x-0 top-1/2 -translate-y-1/2 text-center overflow-hidden"
      >
        <p
          className="font-display font-extrabold uppercase tracking-[-0.05em] text-white/[0.06] leading-none whitespace-nowrap"
          style={{ fontSize: "clamp(5rem, 18vw, 15rem)" }}
        >
          NATAL ÀDAPO
        </p>
      </div>

      {/* Cabeçalho Minimalista */}
      <header className="relative z-10 mx-auto w-full max-w-6xl px-4 sm:px-6 pt-5 flex items-center justify-between gap-4">
        <Link
          href="/"
          aria-label="Voltar ao Portal Público"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/30 bg-white/15 backdrop-blur-xs px-4 py-2 text-xs font-bold text-white hover:bg-white hover:text-[#B91C1C] transition"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" />
          <span>Portal Público</span>
        </Link>

        <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-xs font-bold text-white">
          <HeartHandshake className="h-3.5 w-3.5 text-[#F9C859]" />
          <span className="hidden sm:inline">Dando linha pra sonhar •</span> Natal 2026
        </span>
      </header>

      {/* Cartão Central Focado */}
      <main
        id="main-content"
        className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 py-8"
      >
        <Suspense
          fallback={
            <div className="h-96 w-full max-w-md rounded-2xl bg-white/15 animate-pulse" />
          }
        >
          <LoginFormInner />
        </Suspense>
      </main>

      <footer className="relative z-10 pb-5 px-4 text-center text-[11px] font-medium text-white/75">
        Instituto Àdapo • Sistema de Gestão Solidária • Vermelho Natalino Imersivo
      </footer>
    </div>
  );
}
