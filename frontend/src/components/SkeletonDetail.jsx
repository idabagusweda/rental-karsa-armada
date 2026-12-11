export default function SkeletonDetail() {
  return (
    <div className="max-w-340 mx-auto px-4 md:px-8 py-12 animate-pulse">
      <div className="h-6 bg-zinc-800 rounded w-48 mb-6"></div>
      <div className="h-10 bg-zinc-800 rounded w-1/3 mb-2"></div>
      <div className="h-6 bg-zinc-800 rounded w-1/4 mb-12"></div>
      
      <div className="flex flex-col lg:flex-row gap-8 lg:gap-10">
        <div className="w-full lg:w-2/3 space-y-8">
          <div className="aspect-16/10 bg-zinc-800 rounded-3xl"></div>
          
          <div className="bg-zinc-900 rounded-3xl border border-zinc-800 p-6 md:p-8 space-y-6">
            <div className="space-y-3">
              <div className="h-6 bg-zinc-800 rounded w-32"></div>
              <div className="h-4 bg-zinc-800 rounded w-full"></div>
              <div className="h-4 bg-zinc-800 rounded w-5/6"></div>
              <div className="h-4 bg-zinc-800 rounded w-4/6"></div>
            </div>
            
            <div className="space-y-3 pt-6 border-t border-zinc-800">
              <div className="h-6 bg-zinc-800 rounded w-40"></div>
              <div className="grid grid-cols-2 gap-4">
                <div className="h-16 bg-zinc-800 rounded-xl"></div>
                <div className="h-16 bg-zinc-800 rounded-xl"></div>
                <div className="h-16 bg-zinc-800 rounded-xl"></div>
                <div className="h-16 bg-zinc-800 rounded-xl"></div>
              </div>
            </div>
          </div>

          <div className="bg-zinc-900 rounded-3xl border border-zinc-800 p-6 md:p-8">
            <div className="h-6 bg-zinc-800 rounded w-32 mb-6"></div>
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex gap-4">
                  <div className="w-12 h-12 bg-zinc-800 rounded-full shrink-0"></div>
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-zinc-800 rounded w-32"></div>
                    <div className="h-4 bg-zinc-800 rounded w-full"></div>
                    <div className="h-4 bg-zinc-800 rounded w-4/5"></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="w-full lg:w-1/3">
          <div className="sticky top-24 bg-zinc-900 rounded-3xl border border-zinc-800 p-6 space-y-6">
            <div className="h-6 bg-zinc-800 rounded w-40"></div>
            <div className="h-32 bg-zinc-800 rounded-xl"></div>
            <div className="space-y-3 pt-6 border-t border-zinc-800">
              <div className="flex justify-between">
                <div className="h-4 bg-zinc-800 rounded w-20"></div>
                <div className="h-4 bg-zinc-800 rounded w-24"></div>
              </div>
              <div className="flex justify-between">
                <div className="h-4 bg-zinc-800 rounded w-24"></div>
                <div className="h-4 bg-zinc-800 rounded w-20"></div>
              </div>
            </div>
            <div className="h-12 bg-zinc-800 rounded-xl"></div>
          </div>
        </div>
      </div>
    </div>
  )
}
