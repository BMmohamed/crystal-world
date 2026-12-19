export function Bone({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-2xl bg-soft ${className}`} />;
}

export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="rounded-2xl border border-line bg-surface p-2">
          <Bone className="aspect-square rounded-xl" />
          <Bone className="mt-3 h-4 w-3/4 rounded-full" />
          <Bone className="mt-2 h-3 w-1/2 rounded-full" />
          <Bone className="mt-3 mb-1 h-5 w-1/3 rounded-full" />
        </div>
      ))}
    </div>
  );
}
