import { SkeletonBlock } from "@/components/ui/Skeleton";

export default function AppLoading() {
  return (
    <div className="space-y-6" aria-label="Carregando conteúdo">
      <SkeletonBlock className="h-28 w-full" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SkeletonBlock className="h-24" />
        <SkeletonBlock className="h-24" />
        <SkeletonBlock className="h-24" />
        <SkeletonBlock className="h-24" />
      </div>
      <SkeletonBlock className="h-72 w-full" />
    </div>
  );
}
