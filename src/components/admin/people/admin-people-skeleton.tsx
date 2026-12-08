export function AdminPeopleSkeleton() {
  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-5" aria-busy="true">
      <div className="h-20 animate-pulse bg-white/[0.03]" />
      <div className="h-11 animate-pulse bg-white/[0.03]" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {Array.from({ length: 10 }, (_, index) => (
          <div
            key={index}
            className="h-52 animate-pulse border border-white/[0.06] bg-[#151311]"
          />
        ))}
      </div>
    </div>
  );
}
