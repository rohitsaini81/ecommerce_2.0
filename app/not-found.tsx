import Link from "next/link";

export default function NotFound() {
  return (
    <main className="min-h-[60vh] flex items-center justify-center px-6 py-20">
      <div className="max-w-md text-center space-y-4">
        <p className="text-sm font-brand-mono uppercase tracking-widest text-neutral-500">
          Error 404
        </p>
        <h1 className="text-4xl font-bold font-brand-mono text-neutral-900">
          Page Not Found
        </h1>
        <p className="text-neutral-600 text-sm">
          The page or product you&apos;re looking for doesn&apos;t exist or has
          moved.
        </p>
        <div className="flex items-center justify-center gap-3 pt-4">
          <Link href="/" className="wp-button">
            Go Home
          </Link>
          <Link href="/items/all-items" className="wp-button">
            Browse Shop
          </Link>
        </div>
      </div>
    </main>
  );
}
