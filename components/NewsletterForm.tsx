"use client";

import { useState, type FormEvent } from "react";

export function NewsletterForm({ dark = false }: { dark?: boolean }) {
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
      <p
        className={`text-[10px] uppercase tracking-[0.22em] font-brand-mono mb-3 ${
          dark ? "text-white/45" : "text-neutral-500"
        }`}
      >
        Stay in the Drop Loop
      </p>
      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="email"
          required
          placeholder="you@domain.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={`flex-1 h-11 px-4 rounded-full text-xs font-brand-mono outline-none border transition-colors ${
            dark
              ? "bg-white/8 text-white placeholder:text-white/40 border-white/15 focus:border-[#c8ff00]"
              : "bg-white text-black border-neutral-300 focus:border-black"
          }`}
        />
        <button
          type="submit"
          disabled={submitting}
          className={`h-11 px-5 rounded-full text-xs font-extrabold font-brand-mono uppercase tracking-wider cursor-pointer disabled:opacity-50 transition-transform hover:scale-105 ${
            dark ? "bg-[#c8ff00] text-[#0b0b0c]" : "bg-black text-white"
          }`}
        >
          {submitting ? "..." : "Join"}
        </button>
      </form>
      {status && (
        <p className={`text-xs mt-2 font-brand-mono ${dark ? "text-[#c8ff00]" : "text-green-700"}`}>
          {status}
        </p>
      )}
      {error && (
        <p className={`text-xs mt-2 font-brand-mono ${dark ? "text-red-400" : "text-red-600"}`}>
          {error}
        </p>
      )}
    </div>
  );
}
