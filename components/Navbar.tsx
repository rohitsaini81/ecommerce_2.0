"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAppSelector } from "@/store/hooks";
import { useAuth } from "@/components/StoreProvider";
import {
  gsap,
  prefersReducedMotion,
  registerGsap,
  WP_EASE,
} from "@/lib/gsap";

const NAV_LINKS = [
  { href: "/items/all-items", label: "Shop" },
  { href: "/blogs", label: "Newstand" },
  { href: "/about", label: "Manifesto" },
  { href: "/user-profile", label: "Profile" },
];

export function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [scrolled, setScrolled] = useState(false);

  const navRef = useRef<HTMLDivElement>(null);
  const badgeRef = useRef<HTMLSpanElement>(null);
  const searchPanelRef = useRef<HTMLDivElement>(null);
  const drawerRef = useRef<HTMLElement>(null);

  const { user, wishlistIds } = useAuth();
  const cartItems = useAppSelector((state) => state.cart.items);
  const totalCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  const isDarkHeroRoute =
    pathname === "/" ||
    pathname === "/about" ||
    pathname === "/cart" ||
    pathname === "/admin" ||
    pathname === "/login";

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth >= 900) setMenuOpen(false);
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    registerGsap();
    if (!navRef.current || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.from(navRef.current, {
        y: -36,
        opacity: 0,
        duration: 0.75,
        ease: WP_EASE.expo,
      });
    });
    return () => ctx.revert();
  }, []);

  useEffect(() => {
    if (!badgeRef.current || prefersReducedMotion() || totalCount === 0) return;
    gsap.fromTo(
      badgeRef.current,
      { scale: 1.55 },
      { scale: 1, duration: 0.45, ease: WP_EASE.elastic }
    );
  }, [totalCount]);

  useEffect(() => {
    if (!searchOpen || !searchPanelRef.current || prefersReducedMotion()) return;
    gsap.fromTo(
      searchPanelRef.current,
      { y: -16, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.35, ease: WP_EASE.expo }
    );
  }, [searchOpen]);

  useEffect(() => {
    if (!menuOpen || !drawerRef.current || prefersReducedMotion()) return;
    const links = drawerRef.current.querySelectorAll("[data-drawer-item]");
    const ctx = gsap.context(() => {
      gsap.fromTo(
        drawerRef.current,
        { xPercent: -100 },
        { xPercent: 0, duration: 0.45, ease: WP_EASE.expo }
      );
      gsap.from(links, {
        x: -24,
        opacity: 0,
        stagger: 0.055,
        delay: 0.12,
        duration: 0.45,
        ease: WP_EASE.expo,
      });
    });
    return () => ctx.revert();
  }, [menuOpen]);

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    setSearchOpen(false);
    setMenuOpen(false);
    router.push(
      q ? `/items/all-items?q=${encodeURIComponent(q)}` : "/items/all-items"
    );
  };

  const useLightText = isDarkHeroRoute && !scrolled;

  return (
    <header className="fixed top-0 inset-x-0 z-50 px-3 sm:px-6 pt-3 pointer-events-none">
      <div
        ref={navRef}
        className={`pointer-events-auto max-w-7xl mx-auto h-14 px-4 sm:px-6 rounded-full flex items-center justify-between transition-all duration-300 ${
          scrolled
            ? "bg-[#0b0b0c]/88 text-[#f7f5f0] backdrop-blur-xl shadow-2xl border border-white/12"
            : useLightText
            ? "bg-[#0b0b0c]/45 text-[#f7f5f0] backdrop-blur-md border border-white/15"
            : "bg-white/80 text-[#0b0b0c] backdrop-blur-xl border border-black/10 shadow-sm"
        }`}
      >
        <div className="flex items-center gap-3">
          <button
            type="button"
            aria-label="Toggle navigation menu"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="md:hidden flex flex-col justify-center gap-1.5 w-8 h-8 cursor-pointer"
          >
            <span className="block w-5 h-[1.8px] bg-current rounded-full" />
            <span className="block w-3.5 h-[1.8px] bg-current rounded-full" />
          </button>
          <Link
            href="/"
            className="flex items-center gap-2 font-brand-mono text-sm sm:text-base font-black tracking-tight uppercase"
          >
            <span className="inline-block w-2.5 h-2.5 rounded-full bg-[#c8ff00] ring-2 ring-black/20" />
            World Peace
          </Link>
        </div>

        <nav className="hidden md:flex items-center gap-1" aria-label="Main navigation">
          {NAV_LINKS.map((item) => {
            const active =
              pathname === item.href ||
              (item.href === "/items/all-items" && pathname.startsWith("/items"));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`wp-nav-link ${
                  active ? "text-[#c8ff00] mix-blend-normal" : ""
                } ${active && !scrolled && !useLightText ? "!text-[#1f4dff]" : ""}`}
              >
                {item.label}
              </Link>
            );
          })}
          {user?.role === "admin" && (
            <Link href="/admin" className="wp-nav-link text-[#c8ff00]">
              Admin
            </Link>
          )}
          <Link href={user ? "/user-profile" : "/login"} className="wp-nav-link">
            {user ? user.name.split(" ")[0] : "Sign In"}
          </Link>
        </nav>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-label="Search products"
            onClick={() => setSearchOpen((prev) => !prev)}
            className="flex items-center justify-center w-9 h-9 rounded-full hover:bg-white/15 transition-colors cursor-pointer"
          >
            <svg
              width="17"
              height="17"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
          </button>

          <Link
            href="/wishlist"
            aria-label="Saved wishlist"
            className="relative flex items-center justify-center w-9 h-9 rounded-full hover:bg-white/15 transition-colors"
          >
            <svg
              width="17"
              height="17"
              viewBox="0 0 24 24"
              fill={wishlistIds.length > 0 ? "#ff3d00" : "none"}
              stroke={wishlistIds.length > 0 ? "#ff3d00" : "currentColor"}
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
            </svg>
            {wishlistIds.length > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#ff3d00] text-white text-[10px] font-bold flex items-center justify-center">
                {wishlistIds.length}
              </span>
            )}
          </Link>

          <Link
            href="/cart"
            aria-label="Shopping cart"
            className="relative flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-[#c8ff00] text-[#0b0b0c] text-xs font-brand-mono font-extrabold hover:scale-105 transition-transform"
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
              <line x1="3" y1="6" x2="21" y2="6" />
              <path d="M16 10a4 4 0 0 1-8 0" />
            </svg>
            <span ref={badgeRef}>{totalCount}</span>
          </Link>
        </div>
      </div>

      {searchOpen && (
        <div
          ref={searchPanelRef}
          className="pointer-events-auto max-w-2xl mx-auto mt-2.5 p-3 rounded-2xl bg-[#0b0b0c]/95 text-white backdrop-blur-xl shadow-2xl border border-white/15"
        >
          <form onSubmit={handleSearch} className="flex gap-2">
            <input
              type="search"
              autoFocus
              placeholder="Search runners, heavyweight tees, linen shirts, bags..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="flex-1 h-11 px-4 rounded-xl bg-white/10 text-white placeholder:text-white/45 border border-white/15 focus:border-[#c8ff00] outline-none text-sm font-brand-mono"
            />
            <button
              type="submit"
              className="h-11 px-5 rounded-xl bg-[#c8ff00] text-[#0b0b0c] text-xs font-extrabold font-brand-mono uppercase tracking-wider cursor-pointer hover:opacity-90"
            >
              Go
            </button>
          </form>
        </div>
      )}

      {menuOpen && (
        <div
          className="pointer-events-auto fixed inset-0 z-50 bg-black/55 backdrop-blur-sm md:hidden"
          onClick={() => setMenuOpen(false)}
        >
          <aside
            ref={drawerRef}
            className="w-80 max-w-[84vw] h-full bg-[#0b0b0c] text-[#f7f5f0] p-7 flex flex-col justify-between"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <div className="flex items-center justify-between mb-8 border-b border-white/15 pb-4">
                <span className="font-brand-mono font-black text-base uppercase flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#c8ff00]" />
                  World Peace
                </span>
                <button
                  type="button"
                  aria-label="Close menu"
                  onClick={() => setMenuOpen(false)}
                  className="w-8 h-8 rounded-full border border-white/20 flex items-center justify-center text-sm cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleSearch} className="flex gap-2 mb-8">
                <input
                  type="search"
                  placeholder="Search catalog..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="flex-1 h-10 px-3 rounded-lg bg-white/10 text-white placeholder:text-white/40 border border-white/15 text-xs font-brand-mono"
                />
                <button
                  type="submit"
                  className="h-10 px-3.5 rounded-lg bg-[#c8ff00] text-black text-xs font-bold font-brand-mono"
                >
                  Go
                </button>
              </form>

              <nav className="flex flex-col gap-3">
                {NAV_LINKS.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    data-drawer-item
                    onClick={() => setMenuOpen(false)}
                    className="font-display text-3xl font-bold tracking-tight hover:text-[#c8ff00] transition-colors"
                  >
                    {item.label}
                  </Link>
                ))}
                <Link
                  href="/wishlist"
                  data-drawer-item
                  onClick={() => setMenuOpen(false)}
                  className="font-display text-3xl font-bold tracking-tight hover:text-[#c8ff00] transition-colors"
                >
                  Wishlist ({wishlistIds.length})
                </Link>
                {user?.role === "admin" && (
                  <Link
                    href="/admin"
                    data-drawer-item
                    onClick={() => setMenuOpen(false)}
                    className="font-display text-3xl font-bold tracking-tight text-[#c8ff00]"
                  >
                    Admin
                  </Link>
                )}
              </nav>
            </div>

            <div data-drawer-item className="border-t border-white/15 pt-5">
              <Link
                href={user ? "/user-profile" : "/login"}
                onClick={() => setMenuOpen(false)}
                className="wp-button-acid w-full"
              >
                {user ? `Account (${user.name.split(" ")[0]})` : "Sign In"}
              </Link>
            </div>
          </aside>
        </div>
      )}
    </header>
  );
}
