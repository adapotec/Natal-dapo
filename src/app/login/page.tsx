"use client";

import { Suspense, useActionState, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Eye, EyeOff, HeartHandshake, Lock, Mail, ShieldCheck } from "lucide-react";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { swissInputClass } from "@/components/ui/Field";
import { loginAction } from "./actions";

function LoginFormInner() {
  const searchParams = useSearchParams();
  const statusParam = searchParams.get("status");
  const redirectTo = searchParams.get("redirectTo") ?? "/app/dashboard";

  const [state, formAction, isPending] = useActionState(loginAction, { error: null });
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-[var(--bg-primary)] text-[var(--text-primary)]">
      {/* Painel Institucional ELO Social / Natal Àdapo */}
      <div className="relative overflow-hidden lg:col-span-6 bg-[var(--color-primary)] text-white p-6 sm:p-10 lg:p-14 flex flex-col justify-between">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-white/10"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-20 -bottom-20 h-64 w-64 rounded-full bg-white/10"
        />

        <div className="relative z-10 flex items-center justify-between gap-4">
          <Link
            href="/"
            aria-label="Voltar ao Portal Público"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/25 bg-white/15 px-4 py-2 text-xs font-bold text-white hover:bg-white/25 transition"
          >
            <ArrowLeft className="h-4 w-4" />
            Portal Público
          </Link>

          <div className="rounded-2xl bg-white/95 px-3 py-1.5 shadow-sm">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo/logo-adapo-natal.png"
              alt="Instituto Àdapo Natal"
              className="h-9 w-auto object-contain"
            />
          </div>
        </div>

        <div className="relative z-10 my-10 space-y-5">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/15 border border-white/25 px-3.5 py-1.5 text-xs font-bold text-white">
            <HeartHandshake className="h-3.5 w-3.5 text-[var(--raw-amarelo)]" />
            Dando linha pra sonhar • Instituto Àdapo
          </span>

          <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight leading-[1.08] text-white">
            Natal Solidário Àdapo{" "}
            <span className="inline-block rounded-2xl bg-[var(--raw-amarelo)] px-3 py-0.5 text-[#2B2118]">
              2026
            </span>
          </h1>

          <p className="max-w-[44ch] text-sm sm:text-base text-white/90 leading-relaxed">
            Plataforma solidária para gestão de famílias, arrecadação de cestas e
            brinquedos, contato via WhatsApp e entrega.
          </p>
        </div>

        <div className="relative z-10 rounded-xl border border-white/25 bg-white/10 px-4 py-3 text-xs font-semibold text-white flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--raw-amarelo)]" />
          <span>Acesso exclusivo para Voluntários e Administradores • LGPD</span>
        </div>
      </div>

      {/* Formulário Soft Bento de Login */}
      <main className="lg:col-span-6 flex flex-col justify-center p-6 sm:p-10 lg:p-14 bg-[var(--bg-primary)]">
        <div className="mx-auto w-full max-w-md rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elevated)] p-7 sm:p-9 shadow-[var(--shadow-card)] card-contrast">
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
            <h2 className="mt-5 font-display text-2xl font-extrabold tracking-tight text-[var(--text-primary)]">
              Entrar no Sistema
            </h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Informe suas credenciais liberadas pela coordenação do Natal Àdapo.
            </p>
          </div>

          {statusParam === "inativo" && (
            <Alert variant="warning" title="Conta pendente" className="mb-5">
              Sua conta está inativa ou aguardando liberação do Administrador.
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
                className="mb-1.5 block text-xs font-bold text-[var(--text-secondary)]"
              >
                E-mail cadastrado
              </label>
              <div className="relative">
                <Mail
                  aria-hidden="true"
                  className="h-4 w-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2"
                />
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="voluntario@adapo.org"
                  className={`${swissInputClass} pl-10`}
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-1.5 block text-xs font-bold text-[var(--text-secondary)]"
              >
                Senha de acesso
              </label>
              <div className="relative">
                <Lock
                  aria-hidden="true"
                  className="h-4 w-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2"
                />
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  placeholder="••••••••"
                  className={`${swissInputClass} pl-10 pr-11`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-xl text-[var(--text-muted)] hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)] cursor-pointer transition"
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
              {isPending ? "Entrando..." : "Acessar Painel"}
            </Button>
          </form>

          <div className="mt-6 flex items-start gap-2.5 border-t border-[var(--border-default)] pt-4 text-xs text-[var(--text-secondary)]">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--color-success)] mt-0.5" />
            <p className="leading-relaxed">
              Solicite seu acesso.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginFormInner />
    </Suspense>
  );
}
