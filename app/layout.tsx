import type { Metadata } from "next";
import { Suspense } from "react";
import "./globals.css";
import { StoreProvider } from "@/components/StoreProvider";
import { Navbar } from "@/components/Navbar";
import { NewsletterForm } from "@/components/NewsletterForm";
import {
  AmbientWordmark,
  ScrollProgressBar,
} from "@/components/gsap/MotionPrimitives";
import Link from "next/link";

export const metadata: Metadata = {
  title: "World Peace — Kinetic Apparel & Footwear",
  description:
    "Modern architectural streetwear, everyday runners, organic tees, and carryalls curated by World Peace.",
  icons: {
    icon: "/cart.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-[#f7f5f0] text-[#0b0b0c] font-sans selection:bg-[#c8ff00] selection:text-[#0b0b0c]">
        <Suspense fallback={<div className="min-h-screen bg-[#0b0b0c]" />}>
          <StoreProvider>
            <ScrollProgressBar />
            <Navbar />
            <div className="flex-1">{children}</div>
            <footer className="relative bg-[#0b0b0c] text-[#f7f5f0] pt-16 pb-8 px-6 overflow-hidden">
              <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-10 pb-14 border-b border-white/10">
                <div className="md:col-span-4 space-y-4">
                  <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-white/15 text-[10px] font-brand-mono uppercase tracking-[0.2em] text-[#c8ff00]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#c8ff00] animate-pulse" />
                    Drop 04 — Live Now
                  </span>
                  <p className="font-display text-2xl font-bold tracking-tight">
                    Designed for motion. Built to endure.
                  </p>
                  <p className="text-xs text-white/55 leading-relaxed max-w-xs">
                    Architectural everyday footwear, heavyweight organic cotton
                    tees, and structured carryalls — designed to last beyond a
                    single season.
                  </p>
                </div>

                <div className="md:col-span-4 grid grid-cols-2 gap-6 text-xs font-brand-mono uppercase tracking-wider">
                  <nav className="flex flex-col gap-3">
                    <span className="text-white/35 text-[10px] tracking-[0.2em] mb-1">
                      Explore
                    </span>
                    <Link href="/items/all-items" className="text-white/80 hover:text-[#c8ff00] transition-colors">
                      Shop All
                    </Link>
                    <Link href="/items/shoes" className="text-white/80 hover:text-[#c8ff00] transition-colors">
                      Footwear
                    </Link>
                    <Link href="/items/t-shirts" className="text-white/80 hover:text-[#c8ff00] transition-colors">
                      T-Shirts
                    </Link>
                    <Link href="/items/bags" className="text-white/80 hover:text-[#c8ff00] transition-colors">
                      Bags
                    </Link>
                  </nav>
                  <nav className="flex flex-col gap-3">
                    <span className="text-white/35 text-[10px] tracking-[0.2em] mb-1">
                      Studio
                    </span>
                    <Link href="/about" className="text-white/80 hover:text-[#c8ff00] transition-colors">
                      Who We Are
                    </Link>
                    <Link href="/blogs" className="text-white/80 hover:text-[#c8ff00] transition-colors">
                      Newstand
                    </Link>
                    <Link href="/wishlist" className="text-white/80 hover:text-[#c8ff00] transition-colors">
                      Wishlist
                    </Link>
                    <Link href="/user-profile" className="text-white/80 hover:text-[#c8ff00] transition-colors">
                      Account
                    </Link>
                  </nav>
                </div>

                <div className="md:col-span-4">
                  <NewsletterForm dark />
                </div>
              </div>

              <div className="max-w-7xl mx-auto pt-8 pb-4">
                <AmbientWordmark text="WORLD PEACE" />
              </div>

              <div className="max-w-7xl mx-auto pt-4 flex flex-col sm:flex-row justify-between items-center gap-2 text-[11px] text-white/45 font-brand-mono uppercase tracking-wider">
                <span>&copy; 2026 Rohit Saini &mdash; ZingPixel. All rights reserved.</span>
                <span>Free shipping over ₹100 &bull; Codes: WELCOME10 / PEACE20</span>
              </div>
            </footer>
          </StoreProvider>
        </Suspense>
      </body>
    </html>
  );
}
