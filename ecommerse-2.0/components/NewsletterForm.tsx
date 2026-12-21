"use client";

import { useState, type FormEvent } from "react";

export function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setStatus(null);
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not subscribe.");
      } else {
        setStatus(data.message);
        setEmail("");
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-sm">
      <p className="text-xs uppercase tracking-widest text-neutral-500 font-brand-mono mb-2">
        Join the Newsletter
      </p>
      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="email"
          required
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="flex-1 h-9 px-3 rounded-md border border-neutral-300 bg-white text-sm focus:border-black outline-none"
        />
        <button
          type="submit"
          disabled={submitting}
          className="h-9 px-4 rounded-md bg-black text-white text-xs font-semibold font-brand-mono hover:bg-neutral-800 cursor-pointer disabled:bg-neutral-400"
        >
          {submitting ? "..." : "Subscribe"}
        </button>
      </form>
      {status && <p className="text-xs text-green-700 mt-1.5">{status}</p>}
      {error && <p className="text-xs text-red-600 mt-1.5">{error}</p>}
    </div>
  );
}
