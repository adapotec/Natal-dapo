export function SkeletonBlock({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elevated)] animate-pulse ${className}`}
    />
  );
}
