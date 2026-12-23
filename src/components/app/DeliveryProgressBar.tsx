"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Sparkles } from "lucide-react";

interface DeliveryProgressBarProps {
  cestasEntregues: number;
  cestasVinculadas: number;
  brinquedosEntregues: number;
  brinquedosVinculados: number;
}

interface ProgressStage {
  label: string;
  barColor: string;
  badgeStyle: string;
}

function getProgressStage(pct: number, total: number): ProgressStage {
  if (total === 0) {
    return {
      label: "Sem senhas vinculadas",
      barColor: "var(--border-strong)",
      badgeStyle:
        "bg-[var(--bg-secondary)] text-[var(--text-muted)] border-[var(--border-default)]",
    };
  }
  if (pct >= 100) {
    return {
      label: "100% Concluído!",
      barColor: "#1C9C82",
      badgeStyle:
        "bg-[var(--color-success)] text-white border-transparent shadow-xs",
    };
  }
  if (pct >= 80) {
    return {
      label: `${pct}% • Reta final`,
      barColor: "#2AA986",
      badgeStyle:
        "bg-[var(--color-success-soft)] text-[var(--color-success)] border-[var(--color-success)]/30",
    };
  }
  if (pct >= 50) {
    return {
      label: `${pct}% • Em bom ritmo`,
      barColor: "#D97706",
      badgeStyle:
        "bg-[var(--color-warning-soft)] text-[var(--raw-marrom)] dark:text-[var(--raw-amarelo)] border-amber-500/35",
    };
  }
  if (pct >= 25) {
    return {
      label: `${pct}% • Em andamento`,
      barColor: "#F2632D",
      badgeStyle:
        "bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-[var(--color-primary)]/30",
    };
  }
  return {
    label: `${pct}% • Iniciando entregas`,
    barColor: "#C9242E",
    badgeStyle:
      "bg-[var(--color-danger-soft)] text-[var(--color-danger)] border-[var(--color-danger)]/30",
  };
}

const CONFETTI_COLORS = [
  "#C9242E", // Natalino Crimson
  "#1C9C82", // Pine Emerald
  "#F9C859", // Warm Gold
  "#F2632D", // Coral
  "#3FC1A2", // Mint
  "#FFFFFF", // Snow
];

interface ConfettiParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  color: string;
  tilt: number;
  tiltSpeed: number;
  swayPhase: number;
  swayFreq: number;
  round: boolean;
}

export function DeliveryProgressBar({
  cestasEntregues,
  cestasVinculadas,
  brinquedosEntregues,
  brinquedosVinculados,
}: DeliveryProgressBarProps) {
  const totalVinculadas = cestasVinculadas + brinquedosVinculados;
  const totalEntregues = cestasEntregues + brinquedosEntregues;
  const isComplete = totalVinculadas > 0 && totalEntregues >= totalVinculadas;
  const pct =
    totalVinculadas === 0
      ? 0
      : isComplete
        ? 100
        : Math.min(99, Math.round((totalEntregues / totalVinculadas) * 100));
  const fillScale =
    totalEntregues === 0 ? 0 : Math.max(pct / 100, 0.02);
  const stage = getProgressStage(pct, totalVinculadas);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [replayTick, setReplayTick] = useState(0);

  useEffect(() => {
    if (!isComplete) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = window.innerWidth;
    let height = window.innerHeight;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize);

    const count = 135;
    const particles: ConfettiParticle[] = Array.from({ length: count }, (_, i) => {
      const fromTopSpread = Math.random() * width;
      return {
        x: fromTopSpread,
        y: -20 - Math.random() * height * 0.45,
        vx: (Math.random() - 0.5) * 3.4,
        vy: 2.2 + Math.random() * 3.8,
        w: 6 + Math.random() * 6,
        h: 4 + Math.random() * 5,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        tilt: Math.random() * Math.PI * 2,
        tiltSpeed: (Math.random() - 0.5) * 0.16,
        swayPhase: Math.random() * Math.PI * 2,
        swayFreq: 0.03 + Math.random() * 0.04,
        round: i % 5 === 0,
      };
    });

    const durationMs = 4500;
    const startTime = performance.now();
    let rafId = 0;

    const renderFrame = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      const fade = progress > 0.72 ? Math.max(0, 1 - (progress - 0.72) / 0.28) : 1;

      ctx.clearRect(0, 0, width, height);

      for (const p of particles) {
        p.swayPhase += p.swayFreq;
        p.tilt += p.tiltSpeed;
        p.x += p.vx + Math.sin(p.swayPhase) * 0.9;
        p.y += p.vy;
        p.vy = Math.min(p.vy + 0.035, 6.2);

        ctx.save();
        ctx.globalAlpha = fade;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.tilt);
        ctx.fillStyle = p.color;

        if (p.round) {
          ctx.beginPath();
          ctx.arc(0, 0, p.w * 0.35, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.scale(1, Math.max(0.25, Math.abs(Math.cos(p.tilt))));
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        }
        ctx.restore();
      }

      if (elapsed < durationMs) {
        rafId = requestAnimationFrame(renderFrame);
      } else {
        ctx.clearRect(0, 0, width, height);
      }
    };

    rafId = requestAnimationFrame(renderFrame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      ctx.clearRect(0, 0, width, height);
    };
  }, [isComplete, replayTick]);

  return (
    <>
      {isComplete && (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-50"
        />
      )}

      <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elevated)] px-4 py-3 shadow-[var(--shadow-card)] card-contrast space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-[var(--text-primary)]">
              Progresso das entregas
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold tabular-nums transition-colors duration-500 ${stage.badgeStyle}`}
            >
              {isComplete && <CheckCircle2 className="h-3 w-3 shrink-0" />}
              {stage.label}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-xs text-[var(--text-secondary)] tabular-nums">
            <span>
              <strong className="text-[var(--text-primary)]">
                {totalEntregues}
              </strong>
              /{totalVinculadas} senhas
            </span>
            <span className="hidden sm:inline text-[var(--text-muted)]">•</span>
            <span className="hidden sm:inline text-[11px]">
              Cestas {cestasEntregues}/{cestasVinculadas} • Brinq.{" "}
              {brinquedosEntregues}/{brinquedosVinculados}
            </span>

            {isComplete && (
              <button
                type="button"
                onClick={() => setReplayTick((t) => t + 1)}
                title="Comemorar novamente"
                aria-label="Soltar confetes novamente"
                className="inline-flex min-h-[44px] sm:min-h-[30px] items-center gap-1 rounded-full border border-[var(--color-success)]/35 bg-[var(--color-success-soft)] px-2.5 py-1 text-[11px] font-bold text-[var(--color-success)] hover:brightness-95 transition cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5 shrink-0" />
                <span>Confetes</span>
              </button>
            )}
          </div>
        </div>

        <div
          role="progressbar"
          aria-label="Progresso de entrega das senhas"
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
          className="h-2.5 w-full rounded-full bg-[var(--bg-secondary)] border border-[var(--border-default)] overflow-hidden"
        >
          <div
            className="h-full w-full origin-left rounded-full transition-[transform,background-color] duration-700 ease-out"
            style={{
              transform: `scaleX(${fillScale})`,
              backgroundColor: stage.barColor,
            }}
          />
        </div>
      </div>
    </>
  );
}
