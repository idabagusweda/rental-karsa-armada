export default function SkeletonCard() {
  return (
    <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-card">
      <div className="aspect-16/10 shrink-0 animate-pulse bg-raised" />
      <div className="flex grow flex-col p-5">
        <div className="h-[22px] w-3/4 animate-pulse rounded bg-raised" />
        <div className="mt-1.5 h-4 w-1/2 animate-pulse rounded bg-raised" />
        <div className="mt-3 h-6 w-32 animate-pulse rounded bg-raised" />
        <div className="mt-auto border-t border-line pt-4">
          <div className="mb-4 h-5 w-28 animate-pulse rounded bg-raised" />
          <div className="h-10 w-full animate-pulse rounded-xl bg-raised" />
        </div>
      </div>
    </div>
  )
}

export function SkeletonCardGrid({ count = 9 }) {
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonCard key={i} />
      ))}
    </div>
  )
}
