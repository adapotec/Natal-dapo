import type { ButtonHTMLAttributes, ReactNode } from "react";

export type ButtonVariant =
  | "primary"
  | "pine"
  | "ink"
  | "secondary"
  | "danger"
  | "ghost";

const VARIANT_MAP: Record<ButtonVariant, string> = {
  primary:
    "bg-[var(--color-primary)] text-[var(--text-on-primary)] border-transparent hover:bg-[var(--color-primary-hover)] shadow-sm",
  pine: "bg-[var(--raw-verde)] text-white border-transparent hover:opacity-90 shadow-sm",
  ink: "bg-[#2B2118] text-white border-transparent hover:opacity-90 shadow-sm dark:bg-[#F3EDE4] dark:text-[#2B2118]",
  secondary:
    "bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-default)] hover:bg-[var(--bg-secondary)] shadow-2xs",
  danger:
    "bg-[var(--color-danger)] text-white border-transparent hover:opacity-90 shadow-sm",
  ghost:
    "bg-transparent text-[var(--color-primary)] border-transparent hover:bg-[var(--color-primary-soft)]",
};

export function buttonClasses(
  variant: ButtonVariant = "secondary",
  size: "sm" | "md" | "lg" = "md",
  extra = ""
): string {
  const sizeCls =
    size === "sm"
      ? "min-h-[44px] sm:min-h-[38px] px-3 py-1.5 text-xs"
      : size === "lg"
      ? "min-h-[48px] px-5 py-2.5 text-sm sm:text-base"
      : "min-h-[44px] sm:min-h-[42px] px-4 py-2 text-xs sm:text-sm";

  return `inline-flex items-center justify-center gap-2 rounded-xl border font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${sizeCls} ${VARIANT_MAP[variant]} ${extra}`;
}

export function Button({
  children,
  variant = "secondary",
  size = "md",
  className = "",
  type = "button",
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  children: ReactNode;
  variant?: ButtonVariant;
  size?: "sm" | "md" | "lg";
}) {
  return (
    <button
      type={type}
      className={buttonClasses(variant, size, className)}
      {...rest}
    >
      {children}
    </button>
  );
}
