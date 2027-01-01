"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/StoreProvider";
import type { AddressDTO, OrderDTO } from "@/lib/types";
import { PHONE_REGEX } from "@/lib/validation";
import {
  gsap,
  prefersReducedMotion,
  registerGsap,
  WP_EASE,
} from "@/lib/gsap";

function sanitizePhoneInput(value: string): string {
  const hasPlus = value.trimStart().startsWith("+");
  const digits = value.replace(/\D/g, "").slice(0, 15);
  return hasPlus ? `+${digits}` : digits;
}

export function ProfileView() {
  const router = useRouter();
  const { user, loading, logout, refreshAuth, wishlistIds } = useAuth();
  const [orders, setOrders] = useState<OrderDTO[] | null>(null);
  const [addresses, setAddresses] = useState<AddressDTO[]>([]);
  const [activeTab, setActiveTab] = useState<"orders" | "addresses" | "account">("orders");

  const [editName, setEditName] = useState<string | null>(null);
  const [editPhone, setEditPhone] = useState<string | null>(null);
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);

  const [addrLabel, setAddrLabel] = useState("Home");
  const [addrName, setAddrName] = useState("");
  const [addrStreet, setAddrStreet] = useState("");
  const [addrCity, setAddrCity] = useState("");
  const [addrPostal, setAddrPostal] = useState("");
  const [addrCountry, setAddrCountry] = useState("India");
  const [showAddrForm, setShowAddrForm] = useState(false);

  const rootRef = useRef<HTMLElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user) return;
    let active = true;

    fetch("/api/orders", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : { orders: [] }))
      .then((data) => {
        if (!active) return;
        setOrders(Array.isArray(data.orders) ? data.orders : []);
      })
      .catch(() => {
        if (active) setOrders([]);
      });

    fetch("/api/addresses", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : { addresses: [] }))
      .then((data) => {
        if (!active) return;
        setAddresses(Array.isArray(data.addresses) ? data.addresses : []);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [user]);

  useEffect(() => {
    registerGsap();
    if (!rootRef.current || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.from("[data-prof-bento]", {
        y: 28,
        opacity: 0,
        stagger: 0.08,
        duration: 0.75,
        ease: WP_EASE.expo,
      });
    }, rootRef);
    return () => ctx.revert();
  }, [user]);

  useEffect(() => {
    if (!panelRef.current || prefersReducedMotion()) return;
    gsap.fromTo(
      panelRef.current,
      { y: 18, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.45, ease: WP_EASE.expo }
    );
  }, [activeTab]);

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setProfileMsg(null);
    setProfileError(null);

    const nameValue = (editName ?? user?.name ?? "").trim();
    const phoneValue = (editPhone ?? user?.phone ?? "").trim();

    if (nameValue.length < 2) {
      setProfileError("Name must be at least 2 characters.");
      return;
    }
    if (!phoneValue) {
      setProfileError("Phone number is required.");
      return;
    }
    if (!PHONE_REGEX.test(phoneValue)) {
      setProfileError("Please enter a valid phone number (7–15 digits).");
      return;
    }

    const res = await fetch("/api/auth/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: nameValue,
        phone: phoneValue,
      }),
    });
    if (res.ok) {
      setEditName(null);
      setEditPhone(null);
      await refreshAuth(false);
      setProfileMsg("Profile updated!");
      window.setTimeout(() => setProfileMsg(null), 2000);
    } else {
      const data = await res.json().catch(() => null);
      setProfileError(data?.error ?? "Unable to update profile.");
    }
  };

  const handleAddAddress = async (e: FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/addresses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        label: addrLabel,
        fullName: addrName || user?.name || "",
        street: addrStreet,
        city: addrCity,
        postalCode: addrPostal,
        country: addrCountry,
        isDefault: addresses.length === 0,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      setAddresses((prev) => [data.address, ...prev]);
      setShowAddrForm(false);
      setAddrStreet("");
      setAddrCity("");
      setAddrPostal("");
    }
  };

  const handleDeleteAddress = async (id: number) => {
    const res = await fetch(`/api/addresses/${id}`, { method: "DELETE" });
    if (res.ok) {
      setAddresses((prev) => prev.filter((a) => a.id !== id));
    }
  };

  const handleLogout = async () => {
    await logout();
    router.push("/");
    router.refresh();
  };

  if (loading) {
    return (
      <main className="min-h-[70vh] bg-[#f4f5f8] pt-32 px-6 text-center font-brand-mono text-neutral-500">
        Loading concierge...
      </main>
    );
  }

  if (!user) {
    return (
      <main className="min-h-[85vh] bg-[#f4f5f8] flex items-center justify-center px-6 pt-20">
        <div className="max-w-md w-full bg-white rounded-[28px] wp-box-shadow p-10 text-center space-y-4">
          <h1 className="font-display text-3xl font-black">My Profile</h1>
          <p className="text-neutral-600 text-sm">
            Sign in to view your account details, saved addresses, and order history.
          </p>
          <Link href="/login" className="wp-button mt-2">
            Sign In
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main
      ref={rootRef}
      className="min-h-screen bg-[#f4f5f8] pt-28 pb-20 px-4 sm:px-8"
    >
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Bento Header Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <section
            data-prof-bento
            className="md:col-span-6 bg-[#0b0b0c] text-white rounded-[28px] p-7 sm:p-8 flex flex-col justify-between gap-6"
          >
            <div>
              <span className="text-[10px] font-brand-mono uppercase tracking-[0.22em] text-[#c8ff00]">
                {user.role === "admin" ? "Store Administrator" : "Verified Member"}
              </span>
              <h1 className="font-display text-3xl sm:text-4xl font-black mt-2">
                {user.name}
              </h1>
              <p className="text-xs font-brand-mono text-white/60 mt-1">
                {user.email}
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              {user.role === "admin" && (
                <Link href="/admin" className="wp-button-acid">
                  Admin Console
                </Link>
              )}
              <button
                type="button"
                onClick={handleLogout}
                className="wp-button-ghost border-white/25 text-white hover:bg-white hover:text-black"
              >
                Sign Out
              </button>
            </div>
          </section>

          <div
            data-prof-bento
            className="md:col-span-2 bg-white rounded-[28px] border border-black/8 p-6 flex flex-col justify-between"
          >
            <span className="text-[10px] font-brand-mono uppercase tracking-[0.2em] text-neutral-400">
              Orders
            </span>
            <p className="font-display text-5xl font-black mt-4">
              {orders?.length ?? "—"}
            </p>
          </div>

          <div
            data-prof-bento
            className="md:col-span-2 bg-white rounded-[28px] border border-black/8 p-6 flex flex-col justify-between"
          >
            <span className="text-[10px] font-brand-mono uppercase tracking-[0.2em] text-neutral-400">
              Addresses
            </span>
            <p className="font-display text-5xl font-black mt-4">
              {addresses.length}
            </p>
          </div>

          <Link
            href="/wishlist"
            data-prof-bento
            className="md:col-span-2 bg-[#c8ff00] text-[#0b0b0c] rounded-[28px] p-6 flex flex-col justify-between hover:scale-[1.02] transition-transform"
          >
            <span className="text-[10px] font-brand-mono uppercase tracking-[0.2em] font-bold">
              Wishlist ↗
            </span>
            <p className="font-display text-5xl font-black mt-4">
              {wishlistIds.length}
            </p>
          </Link>
        </div>

        {/* Tab Bar */}
        <div
          data-prof-bento
          className="inline-flex p-1.5 rounded-full bg-white border border-black/10 shadow-sm"
        >
          {(["orders", "addresses", "account"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`px-5 py-2.5 rounded-full text-xs font-bold font-brand-mono uppercase tracking-wider cursor-pointer transition-colors ${
                activeTab === tab
                  ? "bg-[#0b0b0c] text-[#c8ff00]"
                  : "text-neutral-600 hover:text-black"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Active Panel */}
        <div
          ref={panelRef}
          className="bg-white rounded-[28px] border border-black/8 wp-box-shadow p-6 sm:p-8"
        >
          {activeTab === "orders" && (
            <div>
              <div className="flex items-center justify-between border-b border-black/10 pb-4 mb-5">
                <h2 className="font-display text-2xl font-bold">Order History</h2>
                <Link
                  href="/items/all-items"
                  className="text-xs font-brand-mono font-bold uppercase underline hover:text-[#1f4dff]"
                >
                  Continue Shopping
                </Link>
              </div>

              {orders === null ? (
                <p className="text-neutral-500 font-brand-mono py-8">
                  Loading orders...
                </p>
              ) : orders.length === 0 ? (
                <p className="text-neutral-600 font-brand-mono py-8">
                  You haven&apos;t placed any orders yet.
                </p>
              ) : (
                <div className="space-y-4">
                  {orders.map((order) => {
                    const money = (amount: number) =>
                      new Intl.NumberFormat("en-IN", {
                        style: "currency",
                        currency: order.currency ?? "USD",
                      }).format(amount);
                    return (
                      <div
                        key={order.id}
                        className="border border-black/10 rounded-2xl p-5 hover:border-black/30 transition-colors"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-black/5">
                          <Link
                            href={`/orders/${order.id}`}
                            className="font-display font-bold text-lg hover:text-[#1f4dff]"
                          >
                            Order #{order.id}
                          </Link>
                          <span
                            className={`text-[10px] px-3 py-1 rounded-full uppercase font-brand-mono font-bold ${
                              order.status === "cancelled"
                                ? "bg-red-100 text-red-700"
                                : "bg-emerald-100 text-emerald-800"
                            }`}
                          >
                            {order.status}
                          </span>
                          <span className="text-xs text-neutral-500 font-brand-mono">
                            {new Date(order.createdAt).toLocaleDateString()}
                          </span>
                          <span className="font-extrabold font-brand-mono">
                            {money(order.totalAmount)}
                          </span>
                        </div>
                        <div className="mt-3 space-y-2">
                          {order.items.map((item) => (
                            <div
                              key={item.id}
                              className="flex items-center justify-between gap-3 text-sm"
                            >
                              <div className="flex items-center gap-3">
                                <img
                                  src={item.imageUrl}
                                  alt={item.title}
                                  className="w-10 h-10 object-cover rounded-lg"
                                />
                                <span>
                                  {item.title} ({item.size}) &times;{" "}
                                  {item.quantity}
                                </span>
                              </div>
                              <span className="font-brand-mono font-semibold">
                                {money(item.price * item.quantity)}
                              </span>
                            </div>
                          ))}
                        </div>
                        <div className="mt-3 text-right">
                          <Link
                            href={`/orders/${order.id}`}
                            className="text-xs font-brand-mono font-bold uppercase underline hover:text-[#1f4dff]"
                          >
                            View Timeline &rarr;
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeTab === "addresses" && (
            <div className="space-y-5">
              <div className="flex items-center justify-between border-b border-black/10 pb-4">
                <h2 className="font-display text-2xl font-bold">
                  Saved Addresses
                </h2>
                <button
                  type="button"
                  onClick={() => setShowAddrForm((p) => !p)}
                  className="wp-button h-10"
                >
                  {showAddrForm ? "Cancel" : "+ Add Address"}
                </button>
              </div>

              {showAddrForm && (
                <form
                  onSubmit={handleAddAddress}
                  className="space-y-3 bg-[#f7f5f0] p-5 rounded-2xl"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      required
                      placeholder="Label (Home/Work)"
                      value={addrLabel}
                      onChange={(e) => setAddrLabel(e.target.value)}
                      className="p-2.5 border border-black/15 rounded-xl text-sm bg-white"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Full name"
                      value={addrName}
                      onChange={(e) => setAddrName(e.target.value)}
                      className="p-2.5 border border-black/15 rounded-xl text-sm bg-white"
                    />
                  </div>
                  <input
                    type="text"
                    required
                    placeholder="Street address"
                    value={addrStreet}
                    onChange={(e) => setAddrStreet(e.target.value)}
                    className="w-full p-2.5 border border-black/15 rounded-xl text-sm bg-white"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      required
                      placeholder="City"
                      value={addrCity}
                      onChange={(e) => setAddrCity(e.target.value)}
                      className="p-2.5 border border-black/15 rounded-xl text-sm bg-white"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Postal"
                      value={addrPostal}
                      onChange={(e) => setAddrPostal(e.target.value)}
                      className="p-2.5 border border-black/15 rounded-xl text-sm bg-white"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Country"
                      value={addrCountry}
                      onChange={(e) => setAddrCountry(e.target.value)}
                      className="p-2.5 border border-black/15 rounded-xl text-sm bg-white"
                    />
                  </div>
                  <button type="submit" className="wp-button h-10">
                    Save Address
                  </button>
                </form>
              )}

              {addresses.length === 0 ? (
                <p className="text-sm text-neutral-500 font-brand-mono py-4">
                  No saved addresses yet.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {addresses.map((addr) => (
                    <div
                      key={addr.id}
                      className="p-5 rounded-2xl border border-black/10 flex items-start justify-between gap-2 text-sm"
                    >
                      <div>
                        <p className="font-bold font-brand-mono uppercase text-xs">
                          {addr.label}{" "}
                          {addr.isDefault && (
                            <span className="text-emerald-700 ml-1">
                              (Default)
                            </span>
                          )}
                        </p>
                        <p className="font-bold mt-1">{addr.fullName}</p>
                        <p className="text-neutral-600 text-xs mt-0.5">
                          {addr.street}, {addr.city} {addr.postalCode},{" "}
                          {addr.country}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteAddress(addr.id)}
                        className="text-xs text-red-600 hover:underline font-brand-mono cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === "account" && (
            <form
              onSubmit={handleSaveProfile}
              className="max-w-md space-y-4"
            >
              <h2 className="font-display text-2xl font-bold pb-2 border-b border-black/10">
                Account Details
              </h2>
              <div>
                <label
                  htmlFor="profile-name"
                  className="block text-[10px] uppercase tracking-widest font-bold font-brand-mono text-neutral-500 mb-1"
                >
                  Full Name
                </label>
                <input
                  id="profile-name"
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  value={editName ?? user.name}
                  onChange={(e) => {
                    setEditName(e.target.value);
                    setProfileError(null);
                  }}
                  className="w-full h-11 px-4 border border-black/15 rounded-xl text-sm bg-[#faf9f6]"
                />
              </div>
              <div>
                <label
                  htmlFor="profile-phone"
                  className="block text-[10px] uppercase tracking-widest font-bold font-brand-mono text-neutral-500 mb-1"
                >
                  Phone Number <span className="text-red-600">*</span>
                </label>
                <input
                  id="profile-phone"
                  type="tel"
                  inputMode="tel"
                  required
                  minLength={7}
                  maxLength={16}
                  pattern="[+]?[0-9]{7,15}"
                  title="Enter a valid phone number (7–15 digits, optional leading +)"
                  placeholder="e.g. +919876543210"
                  value={editPhone ?? user.phone ?? ""}
                  onChange={(e) => {
                    setEditPhone(sanitizePhoneInput(e.target.value));
                    setProfileError(null);
                  }}
                  className="w-full h-11 px-4 border border-black/15 rounded-xl text-sm bg-[#faf9f6]"
                />
                <p className="text-[11px] font-brand-mono text-neutral-500 mt-1">
                  Digits only (7–15 digits, optional leading +).
                </p>
              </div>
              {profileError && (
                <p className="text-xs text-red-600 font-brand-mono font-bold">
                  {profileError}
                </p>
              )}
              {profileMsg && (
                <p className="text-xs text-emerald-700 font-brand-mono font-bold">
                  {profileMsg}
                </p>
              )}
              <button type="submit" className="wp-button">
                Save Changes
              </button>
            </form>
          )}
        </div>
      </div>
    </main>
  );
}
