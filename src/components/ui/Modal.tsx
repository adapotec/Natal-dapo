"use client";

import type { ReactNode } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";

interface ModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  maxWidthClass?: string;
  accent?: "ink" | "crimson" | "pine";
  children: ReactNode;
}

export function Modal({
  open,
  onOpenChange,
  title,
  description,
  maxWidthClass = "max-w-lg",
  accent = "ink",
  children,
}: ModalProps) {
  const badgeColor =
    accent === "crimson"
      ? "border-b border-[var(--color-danger)]/20 bg-[var(--color-danger-soft)]/50"
      : accent === "pine"
      ? "border-b border-[var(--color-success)]/20 bg-[var(--color-success-soft)]/50"
      : "border-b border-[var(--border-default)] bg-[var(--bg-elevated)]";

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs" />
        <Dialog.Content
          aria-describedby={description ? undefined : undefined}
          className={`fixed left-1/2 top-1/2 z-50 w-[calc(100%-1.5rem)] -translate-x-1/2 -translate-y-1/2 ${maxWidthClass} max-h-[90vh] overflow-y-auto rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elevated)] shadow-2xl card-contrast focus:outline-none custom-scrollbar`}
        >
          <div className={`flex items-start justify-between gap-3 sm:gap-4 p-4 sm:p-5 ${badgeColor}`}>
            <div className="min-w-0">
              <Dialog.Title className="font-display text-base sm:text-lg font-bold text-[var(--text-primary)] leading-tight">
                {title}
              </Dialog.Title>
              {description && (
                <Dialog.Description className="mt-1 text-xs text-[var(--text-secondary)] leading-relaxed">
                  {description}
                </Dialog.Description>
              )}
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Fechar modal"
                className="inline-flex h-11 w-11 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl text-[var(--text-muted)] hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </Dialog.Close>
          </div>
          <div className="p-4 sm:p-6 text-[var(--text-primary)]">{children}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
