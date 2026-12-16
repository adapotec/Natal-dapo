"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

export function CopyPixButton({ pixKey }: { pixKey: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(pixKey);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label="Copiar chave Pix oficial"
      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[var(--raw-amarelo)] px-3.5 py-2 text-xs font-bold text-[#2B2118] hover:brightness-105 transition cursor-pointer shrink-0 shadow-xs"
    >
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5" />
          Pix copiado!
        </>
      ) : (
        <>
          <Copy className="h-3.5 w-3.5" />
          Copiar Pix
        </>
      )}
    </button>
  );
}
