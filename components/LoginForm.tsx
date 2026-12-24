"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/components/StoreProvider";
import {
  gsap,
  prefersReducedMotion,
  registerGsap,
  WP_EASE,
} from "@/lib/gsap";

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

  const rootRef = useRef<HTMLElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const tagRef = useRef<HTMLHeadingElement>(null);
  const pillRef = useRef<HTMLDivElement>(null);

  const rawNext = searchParams.get("next");
  const safeNext =
    rawNext && rawNext.startsWith("/") && !rawNext.startsWith("//")
      ? rawNext
      : "/user-profile";

  useEffect(() => {
    registerGsap();
    if (!rootRef.current || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.from("[data-auth-panel]", {
        y: 36,
        opacity: 0,
        stagger: 0.12,
        duration: 0.85,
        ease: WP_EASE.expo,
      });

      if (tagRef.current) {
        gsap.to(tagRef.current, {
          duration: 1.0,
          scrambleText: {
            text: "ENTER THE STUDIO.",
            chars: "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789",
            speed: 0.55,
          },
        });
      }

      gsap.to("[data-auth-float]", {
        y: -18,
        rotation: 1.5,
        duration: 4.5,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
      });
    }, rootRef);
    return () => ctx.revert();
  }, []);

  useEffect(() => {
    registerGsap();
    if (pillRef.current) {
      gsap.to(pillRef.current, {
        xPercent: formType === "signin" ? 0 : 100,
        duration: 0.4,
        ease: WP_EASE.expo,
      });
    }
    if (formRef.current && !prefersReducedMotion()) {
      gsap.fromTo(
        formRef.current.querySelectorAll("[data-field]"),
        { y: 12, opacity: 0 },
        { y: 0, opacity: 1, stagger: 0.04, duration: 0.4, ease: WP_EASE.expo }
      );
    }
  }, [formType]);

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
    <main
      ref={rootRef}
      className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-[#0b0b0c]"
    >
      {/* Left Kinetic Showcase */}
      <section
        data-auth-panel
        className="hidden lg:flex relative flex-col justify-between p-12 pt-28 overflow-hidden bg-[#0b0b0c] text-[#f7f5f0] border-r border-white/10"
      >
        <div
          aria-hidden="true"
          className="absolute -top-20 -left-20 w-96 h-96 rounded-full bg-[#1f4dff]/25 blur-[120px] pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute bottom-0 right-0 w-80 h-80 rounded-full bg-[#c8ff00]/18 blur-[120px] pointer-events-none"
        />

        <div className="relative z-10 space-y-4">
          <span className="inline-flex items-center gap-2 text-[11px] font-brand-mono uppercase tracking-[0.25em] text-[#c8ff00]">
            <span className="w-2 h-2 rounded-full bg-[#c8ff00]" />
            World Peace Members
          </span>
          <h2
            ref={tagRef}
            className="font-display font-black text-5xl xl:text-6xl leading-[0.95] tracking-[-0.04em]"
          >
            ENTER THE STUDIO.
          </h2>
          <p className="text-white/60 text-sm font-brand-mono max-w-sm">
            Sync your bag across devices, manage saved addresses, track live
            shipments, and access member-only drops.
          </p>
        </div>

        <div data-auth-float className="relative z-10 max-w-md mx-auto w-full my-8">
          <div className="aspect-[16/11] rounded-[28px] overflow-hidden border border-white/15 shadow-2xl">
            <img
              src="/images/brand/bags2.jpg"
              alt="World Peace Studio collection"
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        <p className="relative z-10 text-[11px] font-brand-mono uppercase tracking-widest text-white/40">
          Drop 04 &bull; Secure Member Access &bull; ZingPixel
        </p>
      </section>

      {/* Right Glassmorphic Form */}
      <section className="flex items-center justify-center px-5 pt-28 pb-16 bg-[#f7f5f0]">
        <div
          data-auth-panel
          className="w-full max-w-md bg-white rounded-[30px] wp-box-shadow p-8 sm:p-10 border border-black/10"
        >
          <div className="text-center mb-6">
            <h1 className="font-display text-3xl font-black text-[#0b0b0c]">
              {formType === "signin" ? "Welcome Back" : "Join World Peace"}
            </h1>
            <p className="text-xs font-brand-mono text-neutral-500 mt-1.5">
              {formType === "signin"
                ? "Sign in to access your profile and orders"
                : "Create an account to start shopping"}
            </p>
          </div>

          {/* Animated Sliding Pill Switcher */}
          <div className="relative grid grid-cols-2 p-1 rounded-full bg-neutral-100 border border-black/10 mb-6">
            <div
              ref={pillRef}
              className="absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-full bg-[#0b0b0c] shadow"
            />
            <button
              type="button"
              onClick={() => {
                setFormType("signin");
                setError(null);
              }}
              className={`relative z-10 py-2.5 text-xs font-bold font-brand-mono uppercase tracking-wider cursor-pointer transition-colors ${
                formType === "signin" ? "text-[#c8ff00]" : "text-neutral-600"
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
              className={`relative z-10 py-2.5 text-xs font-bold font-brand-mono uppercase tracking-wider cursor-pointer transition-colors ${
                formType === "signup" ? "text-[#c8ff00]" : "text-neutral-600"
              }`}
            >
              Sign Up
            </button>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-brand-mono">
              {error}
            </div>
          )}

          <form ref={formRef} onSubmit={handleSubmit} className="space-y-4">
            {formType === "signup" && (
              <div data-field>
                <label className="block text-[10px] uppercase tracking-widest font-bold font-brand-mono text-neutral-500 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="Your name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full h-11 px-4 border border-black/15 rounded-xl bg-[#faf9f6] focus:border-black focus:bg-white outline-none text-sm"
                />
              </div>
            )}

            <div data-field>
              <label className="block text-[10px] uppercase tracking-widest font-bold font-brand-mono text-neutral-500 mb-1">
                Email Address
              </label>
              <input
                type="email"
                required
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full h-11 px-4 border border-black/15 rounded-xl bg-[#faf9f6] focus:border-black focus:bg-white outline-none text-sm"
              />
            </div>

            {formType === "signup" && (
              <div data-field>
                <label className="block text-[10px] uppercase tracking-widest font-bold font-brand-mono text-neutral-500 mb-1">
                  Phone (optional)
                </label>
                <input
                  type="tel"
                  placeholder="+91 98765 43210"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full h-11 px-4 border border-black/15 rounded-xl bg-[#faf9f6] focus:border-black focus:bg-white outline-none text-sm"
                />
              </div>
            )}

            <div data-field>
              <label className="block text-[10px] uppercase tracking-widest font-bold font-brand-mono text-neutral-500 mb-1">
                Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full h-11 px-4 border border-black/15 rounded-xl bg-[#faf9f6] focus:border-black focus:bg-white outline-none text-sm"
              />
            </div>

            {formType === "signup" && (
              <div data-field>
                <label className="block text-[10px] uppercase tracking-widest font-bold font-brand-mono text-neutral-500 mb-1">
                  Confirm Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full h-11 px-4 border border-black/15 rounded-xl bg-[#faf9f6] focus:border-black focus:bg-white outline-none text-sm"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="wp-button w-full h-12 mt-2"
            >
              {submitting
                ? "Please wait..."
                : formType === "signin"
                ? "Sign In →"
                : "Create Account →"}
            </button>
          </form>

          {formType === "signin" && (
            <div className="text-center text-[11px] text-neutral-500 mt-6 pt-5 border-t border-black/10 font-brand-mono space-y-1">
              <p>
                Customer: <strong>demo@worldpeace.shop</strong> /{" "}
                <strong>password123</strong>
              </p>
              <p>
                Admin: <strong>admin@worldpeace.shop</strong> /{" "}
                <strong>admin123</strong>
              </p>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
