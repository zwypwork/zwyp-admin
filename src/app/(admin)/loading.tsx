/** Shown while a page reads data; most views come from the shared cache and skip this. */
export default function Loading() {
  return (
    <div aria-busy aria-label="Loading" className="flex flex-col gap-5">
      <div className="h-8 w-48 animate-pulse rounded-lg bg-line/70" />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-20 animate-pulse rounded-xl bg-white ring-1 ring-line" />
        ))}
      </div>
      <div className="h-80 animate-pulse rounded-xl bg-white ring-1 ring-line" />
    </div>
  );
}
