"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/StoreProvider";
import type { AddressDTO, OrderDTO } from "@/lib/types";

export function ProfileView() {
  const router = useRouter();
  const { user, loading, logout, refreshAuth } = useAuth();
  const [orders, setOrders] = useState<OrderDTO[] | null>(null);
  const [addresses, setAddresses] = useState<AddressDTO[]>([]);

  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [profileMsg, setProfileMsg] = useState<string | null>(null);

  const [addrLabel, setAddrLabel] = useState("Home");
  const [addrName, setAddrName] = useState("");
  const [addrStreet, setAddrStreet] = useState("");
  const [addrCity, setAddrCity] = useState("");
  const [addrPostal, setAddrPostal] = useState("");
  const [addrCountry, setAddrCountry] = useState("United States");
  const [showAddrForm, setShowAddrForm] = useState(false);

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

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setProfileMsg(null);
    const res = await fetch("/api/auth/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: editName || user?.name || "",
        phone: editPhone,
      }),
    });
    if (res.ok) {
      await refreshAuth(false);
      setProfileMsg("Profile updated!");
      window.setTimeout(() => setProfileMsg(null), 2000);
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
      <main className="max-w-4xl mx-auto px-6 py-16 text-center font-brand-mono text-neutral-500">
        Loading profile...
      </main>
    );
  }

  if (!user) {
    return (
      <main className="max-w-lg mx-auto px-6 py-20 text-center">
        <div className="bg-white rounded-2xl wp-box-shadow p-10">
          <h1 className="text-2xl font-bold font-brand-mono">My Profile</h1>
          <p className="text-neutral-600 mt-3">
            Sign in to view your account details, saved addresses, and order history.
          </p>
          <Link href="/login" className="wp-button mt-6">
            Sign In
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-5xl mx-auto px-6 py-10 space-y-8">
      <section className="bg-white rounded-2xl wp-box-shadow p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-widest text-neutral-500 font-brand-mono">
            {user.role === "admin" ? "Store Administrator" : "Verified Member"}
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold font-brand-mono mt-1">
            Welcome, {user.name}
          </h1>
          <p className="text-sm text-neutral-600 mt-1">{user.email}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          {user.role === "admin" && (
            <Link href="/admin" className="wp-button">
              Admin Panel
            </Link>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="wp-button"
          >
            Sign Out
          </button>
        </div>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Edit Profile */}
        <section className="bg-white rounded-2xl wp-box-shadow p-6">
          <h2 className="text-lg font-bold font-brand-mono mb-4">
            Account Details
          </h2>
          <form onSubmit={handleSaveProfile} className="space-y-3">
            <div>
              <label className="block text-xs font-brand-mono text-neutral-600 mb-1">
                Full Name
              </label>
              <input
                type="text"
                defaultValue={user.name}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full p-2.5 border border-neutral-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-brand-mono text-neutral-600 mb-1">
                Phone
              </label>
              <input
                type="tel"
                defaultValue={user.phone ?? ""}
                onChange={(e) => setEditPhone(e.target.value)}
                className="w-full p-2.5 border border-neutral-300 rounded-lg text-sm"
              />
            </div>
            {profileMsg && (
              <p className="text-xs text-green-700 font-brand-mono">{profileMsg}</p>
            )}
            <button
              type="submit"
              className="h-10 px-5 rounded-md bg-black text-white text-sm font-brand-mono font-bold hover:bg-neutral-800 cursor-pointer"
            >
              Save Changes
            </button>
          </form>
        </section>

        {/* Saved Addresses */}
        <section className="bg-white rounded-2xl wp-box-shadow p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold font-brand-mono">
              Saved Addresses
            </h2>
            <button
              type="button"
              onClick={() => setShowAddrForm((p) => !p)}
              className="text-xs font-brand-mono underline font-bold cursor-pointer"
            >
              {showAddrForm ? "Cancel" : "+ Add New"}
            </button>
          </div>

          {showAddrForm && (
            <form onSubmit={handleAddAddress} className="space-y-2 border-b pb-4">
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  placeholder="Label (Home/Work)"
                  value={addrLabel}
                  onChange={(e) => setAddrLabel(e.target.value)}
                  className="p-2 border border-neutral-300 rounded text-xs"
                />
                <input
                  type="text"
                  required
                  placeholder="Full name"
                  value={addrName}
                  onChange={(e) => setAddrName(e.target.value)}
                  className="p-2 border border-neutral-300 rounded text-xs"
                />
              </div>
              <input
                type="text"
                required
                placeholder="Street address"
                value={addrStreet}
                onChange={(e) => setAddrStreet(e.target.value)}
                className="w-full p-2 border border-neutral-300 rounded text-xs"
              />
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  required
                  placeholder="City"
                  value={addrCity}
                  onChange={(e) => setAddrCity(e.target.value)}
                  className="p-2 border border-neutral-300 rounded text-xs"
                />
                <input
                  type="text"
                  required
                  placeholder="Postal"
                  value={addrPostal}
                  onChange={(e) => setAddrPostal(e.target.value)}
                  className="p-2 border border-neutral-300 rounded text-xs"
                />
                <input
                  type="text"
                  required
                  placeholder="Country"
                  value={addrCountry}
                  onChange={(e) => setAddrCountry(e.target.value)}
                  className="p-2 border border-neutral-300 rounded text-xs"
                />
              </div>
              <button
                type="submit"
                className="h-9 px-4 rounded bg-black text-white text-xs font-brand-mono font-bold cursor-pointer"
              >
                Save Address
              </button>
            </form>
          )}

          {addresses.length === 0 ? (
            <p className="text-sm text-neutral-500 font-brand-mono">
              No saved addresses yet.
            </p>
          ) : (
            <div className="space-y-2.5">
              {addresses.map((addr) => (
                <div
                  key={addr.id}
                  className="p-3 rounded-lg border border-neutral-200 flex items-start justify-between gap-2 text-xs"
                >
                  <div>
                    <p className="font-bold font-brand-mono">
                      {addr.label}{" "}
                      {addr.isDefault && (
                        <span className="text-green-700">(Default)</span>
                      )}
                    </p>
                    <p className="text-neutral-700">{addr.fullName}</p>
                    <p className="text-neutral-600">
                      {addr.street}, {addr.city} {addr.postalCode}, {addr.country}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteAddress(addr.id)}
                    className="text-red-600 hover:underline cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Order History */}
      <section className="bg-white rounded-2xl wp-box-shadow p-6 sm:p-8">
        <div className="flex items-center justify-between border-b border-neutral-200 pb-4 mb-4">
          <h2 className="text-xl font-bold font-brand-mono">Order History</h2>
          <Link
            href="/items/all-items"
            className="text-sm font-brand-mono underline text-neutral-700 hover:text-black"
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
            {orders.map((order) => (
              <div
                key={order.id}
                className="border border-neutral-200 rounded-xl p-4 sm:p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-neutral-100">
                  <Link
                    href={`/orders/${order.id}`}
                    className="font-bold font-brand-mono hover:underline"
                  >
                    Order #{order.id}
                  </Link>
                  <span
                    className={`text-xs px-2.5 py-1 rounded-full uppercase font-brand-mono font-semibold ${
                      order.status === "cancelled"
                        ? "bg-red-100 text-red-700"
                        : "bg-green-100 text-green-800"
                    }`}
                  >
                    {order.status}
                  </span>
                  <span className="text-sm text-neutral-500 font-brand-mono">
                    {new Date(order.createdAt).toLocaleDateString()}
                  </span>
                  <span className="font-bold font-brand-mono">
                    {new Intl.NumberFormat("en-IN", { style: "currency", currency: order.currency ?? "USD" }).format(order.totalAmount)}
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
                          className="w-10 h-10 object-cover rounded"
                        />
                        <span>
                          {item.title} ({item.size}) &times; {item.quantity}
                        </span>
                      </div>
                      <span className="font-brand-mono">
                        {new Intl.NumberFormat("en-IN", { style: "currency", currency: order.currency ?? "USD" }).format(item.price * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="mt-3 text-right">
                  <Link
                    href={`/orders/${order.id}`}
                    className="text-xs font-brand-mono font-semibold underline hover:text-blue-700"
                  >
                    View Order Details &rarr;
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
