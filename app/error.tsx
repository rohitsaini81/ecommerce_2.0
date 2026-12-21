"use client";

import Link from "next/link";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="min-h-[60vh] flex items-center justify-center px-6 py-20">
      <div className="max-w-md text-center space-y-4 bg-white rounded-2xl wp-box-shadow p-10">
        <p className="text-xs font-brand-mono uppercase tracking-widest text-red-600">
          Something went wrong
        </p>
        <h1 className="text-2xl font-bold font-brand-mono text-neutral-900">
          Unexpected Error
        </h1>
        <p className="text-neutral-600 text-sm">
          {error.message || "Please try again in a moment."}
        </p>
        <div className="flex items-center justify-center gap-3 pt-3">
          <button type="button" onClick={() => reset()} className="wp-button">
            Try Again
          </button>
          <Link href="/" className="wp-button">
            Home
          </Link>
        </div>
      </div>
    </main>
  );
}
