import { Bone, ProductGridSkeleton } from "@/components/ui/Skeletons";

export default function StoreLoading() {
  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 pt-4 pb-24 sm:px-6" aria-busy="true">
      <Bone className="h-12" />
      <Bone className="aspect-square rounded-3xl sm:aspect-[21/9]" />
      <div className="flex gap-3 overflow-hidden">
        {Array.from({ length: 6 }, (_, i) => (
          <Bone key={i} className="size-16 shrink-0" />
        ))}
      </div>
      <ProductGridSkeleton />
    </div>
  );
}
