"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAppSelector } from "@/store/hooks";
import { useAuth } from "@/components/StoreProvider";

const NAV_LINKS = [
  { href: "/items/all-items", label: "Shop" },
  { href: "/blogs", label: "Newstand" },
  { href: "/about", label: "Who We Are" },
  { href: "/user-profile", label: "My Profile" },
];

export function Navbar() {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const { user, wishlistIds } = useAuth();
  const cartItems = useAppSelector((state) => state.cart.items);
  const totalCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth >= 900) {
        setMenuOpen(false);
      }
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    setSearchOpen(false);
    setMenuOpen(false);
    router.push(q ? `/items/all-items?q=${encodeURIComponent(q)}` : "/items/all-items");
  };

  return (
    <header id="navbarmain">
      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-label="Toggle navigation menu"
          onClick={() => setMenuOpen((prev) => !prev)}
          className="md:hidden flex items-center justify-center w-9 h-9 rounded-md hover:bg-neutral-100 cursor-pointer"
        >
          <img
            src="/images/icons/menu.png"
            alt="menu"
            className="w-6 h-6 object-contain"
          />
        </button>
        <Link
          href="/"
          className="wp-nav-link text-lg font-extrabold tracking-tight text-black"
        >
          World Peace
        </Link>
      </div>

      <nav className="hidden md:flex items-center gap-1" aria-label="Main navigation">
        {NAV_LINKS.map((item) => (
          <Link key={item.href} href={item.href} className="wp-nav-link">
            {item.label}
          </Link>
        ))}
        {user?.role === "admin" && (
          <Link href="/admin" className="wp-nav-link text-blue-700">
            Admin
          </Link>
        )}
        <Link href={user ? "/user-profile" : "/login"} className="wp-nav-link">
          {user ? user.name.split(" ")[0] : "Sign In"}
        </Link>
      </nav>

      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label="Search products"
          onClick={() => setSearchOpen((prev) => !prev)}
          className="flex items-center justify-center w-9 h-9 rounded-full hover:bg-neutral-100 transition-colors cursor-pointer text-sm"
        >
          <svg
            width="18"
            height="18"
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
          className="relative flex items-center justify-center w-9 h-9 rounded-full hover:bg-neutral-100 transition-colors"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill={wishlistIds.length > 0 ? "#ef4444" : "none"}
            stroke={wishlistIds.length > 0 ? "#ef4444" : "currentColor"}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
          </svg>
          {wishlistIds.length > 0 && (
            <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
              {wishlistIds.length}
            </span>
          )}
        </Link>

        <Link
          href="/cart"
          aria-label="Shopping cart"
          className="relative flex items-center justify-center w-10 h-10 rounded-full hover:bg-neutral-100 transition-colors"
        >
          <img
            src="/images/icons/cart-icon.png"
            alt="Cart"
            className="w-7 h-7 object-contain"
          />
          {totalCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-black text-white text-[11px] font-bold flex items-center justify-center">
              {totalCount}
            </span>
          )}
        </Link>
      </div>

      {searchOpen && (
        <div className="absolute top-[70px] inset-x-0 bg-white border-b border-neutral-200 shadow-md px-6 py-4 z-50">
          <form onSubmit={handleSearch} className="max-w-2xl mx-auto flex gap-2">
            <input
              type="search"
              autoFocus
              placeholder="Search shoes, t-shirts, linen shirts, bags..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="flex-1 h-10 px-4 rounded-lg border border-neutral-300 focus:border-black outline-none text-sm font-brand-mono"
            />
            <button
              type="submit"
              className="h-10 px-5 rounded-lg bg-black text-white text-sm font-semibold font-brand-mono hover:bg-neutral-800 cursor-pointer"
            >
              Search
            </button>
          </form>
        </div>
      )}

      {menuOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/35 md:hidden"
          onClick={() => setMenuOpen(false)}
        >
          <aside
            className="wp-drawer-animate w-72 max-w-[80vw] h-full bg-white shadow-xl p-6 flex flex-col gap-2"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3 border-b border-neutral-200 pb-3">
              <span className="font-bold text-lg">World Peace</span>
              <button
                type="button"
                aria-label="Close menu"
                onClick={() => setMenuOpen(false)}
                className="p-1 cursor-pointer"
              >
                <img
                  src="/images/icons/add.svg"
                  alt="Close"
                  className="w-6 h-6 rotate-45"
                />
              </button>
            </div>
            <form onSubmit={handleSearch} className="flex gap-2 mb-3">
              <input
                type="search"
                placeholder="Search..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="flex-1 h-9 px-3 rounded-md border border-neutral-300 text-sm"
              />
              <button
                type="submit"
                className="h-9 px-3 rounded-md bg-black text-white text-xs font-semibold"
              >
                Go
              </button>
            </form>
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className="wp-nav-link text-base border-b border-neutral-100 py-2.5"
              >
                {item.label}
              </Link>
            ))}
            <Link
              href="/wishlist"
              onClick={() => setMenuOpen(false)}
              className="wp-nav-link text-base border-b border-neutral-100 py-2.5"
            >
              Wishlist ({wishlistIds.length})
            </Link>
            {user?.role === "admin" && (
              <Link
                href="/admin"
                onClick={() => setMenuOpen(false)}
                className="wp-nav-link text-base text-blue-700 border-b border-neutral-100 py-2.5"
              >
                Admin Dashboard
              </Link>
            )}
            <Link
              href={user ? "/user-profile" : "/login"}
              onClick={() => setMenuOpen(false)}
              className="wp-nav-link text-base py-2.5"
            >
              {user ? `Account (${user.name.split(" ")[0]})` : "Sign In"}
            </Link>
          </aside>
        </div>
      )}
    </header>
  );
}
