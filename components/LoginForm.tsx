"use client";

import { useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/components/StoreProvider";

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refreshAuth } = useAuth();

  const [formType, setFormType] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const rawNext = searchParams.get("next");
  const safeNext =
    rawNext && rawNext.startsWith("/") && !rawNext.startsWith("//")
      ? rawNext
      : "/user-profile";

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (formType === "signup" && password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const endpoint =
        formType === "signin" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        formType === "signin"
          ? { email, password }
          : { name, email, phone, password };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Authentication failed.");
        return;
      }

      // Merge any guest cart items into the authenticated server cart
      await refreshAuth(true);
      router.push(safeNext);
      router.refresh();
    } catch {
      setError("Unable to reach server. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-[calc(100vh-140px)] flex items-center justify-center bg-neutral-100 px-4 py-12">
      <div className="w-full max-w-md bg-white wp-box-shadow rounded-2xl p-8">
        <div className="text-center mb-6">
          <h1 className="text-2xl font-bold font-brand-mono">World Peace</h1>
          <p className="text-sm text-neutral-500 mt-1">
            {formType === "signin"
              ? "Sign in to access your profile and orders"
              : "Create an account to start shopping"}
          </p>
        </div>

        <div className="flex border-b border-neutral-200 mb-6">
          <button
            type="button"
            onClick={() => {
              setFormType("signin");
              setError(null);
            }}
            className={`w-1/2 text-center font-bold p-3 text-sm font-brand-mono cursor-pointer transition-colors ${
              formType === "signin"
                ? "border-b-2 border-blue-600 text-blue-600"
                : "text-neutral-500 hover:text-neutral-800"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setFormType("signup");
              setError(null);
            }}
            className={`w-1/2 text-center font-bold p-3 text-sm font-brand-mono cursor-pointer transition-colors ${
              formType === "signup"
                ? "border-b-2 border-blue-600 text-blue-600"
                : "text-neutral-500 hover:text-neutral-800"
            }`}
          >
            Sign Up
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {formType === "signup" && (
            <div>
              <label className="block text-xs font-semibold text-neutral-600 mb-1">
                Full Name
              </label>
              <input
                type="text"
                required
                placeholder="Your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full p-2.5 border border-neutral-300 rounded-lg focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-neutral-600 mb-1">
              Email Address
            </label>
            <input
              type="email"
              required
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full p-2.5 border border-neutral-300 rounded-lg focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
            />
          </div>

          {formType === "signup" && (
            <div>
              <label className="block text-xs font-semibold text-neutral-600 mb-1">
                Phone (optional)
              </label>
              <input
                type="tel"
                placeholder="+1-555-0100"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full p-2.5 border border-neutral-300 rounded-lg focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-neutral-600 mb-1">
              Password
            </label>
            <input
              type="password"
              required
              minLength={6}
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full p-2.5 border border-neutral-300 rounded-lg focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
            />
          </div>

          {formType === "signup" && (
            <div>
              <label className="block text-xs font-semibold text-neutral-600 mb-1">
                Confirm Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                placeholder="••••••••"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full p-2.5 border border-neutral-300 rounded-lg focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white font-semibold py-2.5 rounded-lg font-brand-mono transition-colors cursor-pointer"
          >
            {submitting
              ? "Please wait..."
              : formType === "signin"
              ? "Sign In"
              : "Create Account"}
          </button>
        </form>

        {formType === "signin" && (
          <div className="text-center text-[11px] text-neutral-500 mt-5 font-brand-mono space-y-1">
            <p>
              Demo Customer: <strong>demo@worldpeace.shop</strong> /{" "}
              <strong>password123</strong>
            </p>
            <p>
              Demo Admin: <strong>admin@worldpeace.shop</strong> /{" "}
              <strong>admin123</strong>
            </p>
          </div>
        )}
      </div>
    </main>
  );
}
