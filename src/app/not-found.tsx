import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center px-5 text-center">
      <div>
        <h1 className="font-display text-2xl text-ink-violet">Not found</h1>
        <p className="mt-1 text-sm text-muted">That record doesn&apos;t exist, or it was removed.</p>
        <Link href="/" className="mt-4 inline-block text-sm font-semibold text-violet">Back to overview</Link>
      </div>
    </main>
  );
}
