import type { Metadata } from "next";
import { Suspense } from "react";
import "./globals.css";
import { StoreProvider } from "@/components/StoreProvider";
import { Navbar } from "@/components/Navbar";
import { NewsletterForm } from "@/components/NewsletterForm";
import Link from "next/link";

export const metadata: Metadata = {
  title: "World Peace — Curated Apparel & Footwear",
  description:
    "Shop the latest trends in shoes, t-shirts, tailored shirts, and studio bags at World Peace.",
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
      <body className="min-h-full flex flex-col bg-white text-neutral-900 font-sans">
        <Suspense fallback={<div className="min-h-screen bg-white" />}>
          <StoreProvider>
            <Navbar />
            <div className="flex-1 pt-[70px]">{children}</div>
            <footer className="border-t border-neutral-200 bg-neutral-50 py-10 px-6 mt-12">
              <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
                <div>
                  <p className="font-brand-mono font-bold text-lg text-neutral-900">
                    World Peace
                  </p>
                  <p className="text-xs text-neutral-600 mt-2 leading-relaxed max-w-xs">
                    Minimal, durable everyday apparel and footwear built with
                    Next.js and Drizzle ORM.
                  </p>
                </div>

                <nav className="grid grid-cols-2 gap-2 text-sm text-neutral-600">
                  <Link href="/items/all-items" className="hover:text-black">
                    Shop All
                  </Link>
                  <Link href="/wishlist" className="hover:text-black">
                    Wishlist
                  </Link>
                  <Link href="/blogs" className="hover:text-black">
                    Newstand
                  </Link>
                  <Link href="/cart" className="hover:text-black">
                    Cart
                  </Link>
                  <Link href="/about" className="hover:text-black">
                    Who We Are
                  </Link>
                  <Link href="/user-profile" className="hover:text-black">
                    My Account
                  </Link>
                </nav>

                <NewsletterForm />
              </div>
              <div className="max-w-6xl mx-auto border-t border-neutral-200 mt-8 pt-6 flex flex-col sm:flex-row justify-between items-center gap-2 text-xs text-neutral-500 font-brand-mono">
                <span>&copy; 2026 World Peace Store</span>
                <span>Free shipping over $100 &bull; Code: WELCOME10</span>
              </div>
            </footer>
          </StoreProvider>
        </Suspense>
      </body>
    </html>
  );
}
