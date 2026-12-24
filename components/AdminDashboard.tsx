"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useAuth } from "@/components/StoreProvider";
import type { OrderDTO, ProductDTO } from "@/lib/types";
import { GsapCounter } from "@/components/gsap/MotionPrimitives";
import {
  gsap,
  prefersReducedMotion,
  registerGsap,
  WP_EASE,
} from "@/lib/gsap";

interface AdminStats {
  revenueByCurrency: { currency: string; amount: number }[];
  orderCount: number;
  productCount: number;
  customerCount: number;
  subscriberCount: number;
}

export function AdminDashboard() {
  const { user, loading: authLoading } = useAuth();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [orders, setOrders] = useState<OrderDTO[]>([]);
  const [products, setProducts] = useState<ProductDTO[]>([]);
  const [tab, setTab] = useState<"orders" | "products">("orders");
  const [error, setError] = useState<string | null>(null);

  const [newTitle, setNewTitle] = useState("");
  const [newSlug, setNewSlug] = useState("");
  const [newCategory, setNewCategory] = useState<
    "shoes" | "t-shirts" | "pant-shirts" | "bags"
  >("shoes");
  const [newPrice, setNewPrice] = useState("79.00");
  const [newStock, setNewStock] = useState("20");
  const [newSizes, setNewSizes] = useState("S,M,L,XL");
  const [newImageUrl, setNewImageUrl] = useState("/images/collections/tshirt.jpg");
  const [newDescription, setNewDescription] = useState("");
  const [creating, setCreating] = useState(false);

  const rootRef = useRef<HTMLElement>(null);

  const loadData = async () => {
    const res = await fetch("/api/admin/overview", { cache: "no-store" });
    if (!res.ok) {
      setError("Admin access required.");
      return;
    }
    const data = await res.json();
    setStats(data.stats);
    setOrders(data.orders ?? []);
    setProducts(data.products ?? []);
  };

  useEffect(() => {
    if (authLoading || !user || user.role !== "admin") return;
    let active = true;
    fetch("/api/admin/overview", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setStats(data.stats);
        setOrders(data.orders ?? []);
        setProducts(data.products ?? []);
      })
      .catch(() => {
        if (active) setError("Unable to load admin data.");
      });
    return () => {
      active = false;
    };
  }, [user, authLoading]);

  useEffect(() => {
    registerGsap();
    if (!stats || !rootRef.current || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.from("[data-adm-kpi]", {
        y: 26,
        opacity: 0,
        stagger: 0.07,
        duration: 0.7,
        ease: WP_EASE.expo,
      });
    }, rootRef);
    return () => ctx.revert();
  }, [stats]);

  const handleStatusChange = async (orderId: number, status: string) => {
    const res = await fetch(`/api/admin/orders/${orderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status } : o))
      );
    } else {
      const data = await res.json();
      setError(data.error ?? "Unable to update order");
    }
  };

  const handleCreateProduct = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setCreating(true);
    try {
      const res = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newTitle,
          slug: newSlug,
          category: newCategory,
          price: Number(newPrice),
          stock: Number(newStock),
          sizes: newSizes,
          imageUrl: newImageUrl,
          description: newDescription,
          featured: false,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to create product.");
        return;
      }
      setNewTitle("");
      setNewSlug("");
      setNewDescription("");
      await loadData();
    } finally {
      setCreating(false);
    }
  };

  const handleStockBump = async (product: ProductDTO, delta: number) => {
    const nextStock = Math.max(0, product.stock + delta);
    const res = await fetch(`/api/admin/products/${product.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stock: nextStock }),
    });
    if (res.ok) {
      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? { ...p, stock: nextStock } : p))
      );
    }
  };

  const handleDeleteProduct = async (productId: number) => {
    setError(null);
    const res = await fetch(`/api/admin/products/${productId}`, {
      method: "DELETE",
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.error ?? "Cannot delete product.");
      return;
    }
    setProducts((prev) => prev.filter((p) => p.id !== productId));
  };

  if (authLoading) {
    return (
      <main className="min-h-screen bg-[#090b10] text-white/60 pt-32 px-6 text-center font-brand-mono">
        Booting command console...
      </main>
    );
  }

  if (!user || user.role !== "admin") {
    return (
      <main className="min-h-screen bg-[#090b10] text-white flex items-center justify-center px-6 pt-20">
        <div className="max-w-md w-full wp-glass-dark rounded-[28px] p-10 text-center space-y-4">
          <span className="text-[10px] font-brand-mono uppercase tracking-[0.25em] text-[#c8ff00]">
            Restricted Zone
          </span>
          <h1 className="font-display text-3xl font-black">
            Admin Access Required
          </h1>
          <p className="text-white/60 text-sm">
            Sign in with an administrator account (demo: admin@worldpeace.shop /
            admin123).
          </p>
          <Link href="/login?next=/admin" className="wp-button-acid mt-2">
            Sign In
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main
      ref={rootRef}
      className="min-h-screen bg-[#090b10] text-[#f7f5f0] pt-28 pb-20 px-4 sm:px-8"
    >
      <div className="max-w-7xl mx-auto space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/10 pb-6">
          <div>
            <span className="inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.25em] text-[#c8ff00] font-brand-mono">
              <span className="w-2 h-2 rounded-full bg-[#c8ff00] animate-pulse" />
              Command Center — Live
            </span>
            <h1 className="font-display text-4xl sm:text-5xl font-black mt-1">
              Admin Dashboard
            </h1>
          </div>
          <Link
            href="/items/all-items"
            className="text-xs font-brand-mono uppercase tracking-widest text-white/65 hover:text-[#c8ff00]"
          >
            View Live Store &rarr;
          </Link>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-red-500/15 border border-red-400/40 text-red-300 text-sm font-brand-mono">
            {error}
          </div>
        )}

        {stats && (
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            <div data-adm-kpi className="wp-glass-dark rounded-2xl p-5">
              <p className="text-[10px] uppercase tracking-[0.2em] text-white/45 font-brand-mono">
                Revenue
              </p>
              <p className="text-lg sm:text-xl font-black font-brand-mono mt-2 text-[#c8ff00] break-words">
                {stats.revenueByCurrency
                  .map((r) => `${r.currency} ${r.amount.toFixed(2)}`)
                  .join(" / ") || "INR 0.00"}
              </p>
            </div>
            {[
              { label: "Orders", value: stats.orderCount },
              { label: "Products", value: stats.productCount },
              { label: "Customers", value: stats.customerCount },
              { label: "Subscribers", value: stats.subscriberCount },
            ].map((kpi) => (
              <div
                key={kpi.label}
                data-adm-kpi
                className="wp-glass-dark rounded-2xl p-5"
              >
                <p className="text-[10px] uppercase tracking-[0.2em] text-white/45 font-brand-mono">
                  {kpi.label}
                </p>
                <p className="text-3xl font-black font-brand-mono mt-2">
                  <GsapCounter value={kpi.value} />
                </p>
              </div>
            ))}
          </div>
        )}

        <div className="inline-flex p-1 rounded-full bg-white/5 border border-white/10">
          <button
            type="button"
            onClick={() => setTab("orders")}
            className={`px-5 py-2.5 rounded-full text-xs font-bold font-brand-mono uppercase tracking-wider cursor-pointer transition-colors ${
              tab === "orders"
                ? "bg-[#c8ff00] text-[#0b0b0c]"
                : "text-white/60 hover:text-white"
            }`}
          >
            Orders ({orders.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("products")}
            className={`px-5 py-2.5 rounded-full text-xs font-bold font-brand-mono uppercase tracking-wider cursor-pointer transition-colors ${
              tab === "products"
                ? "bg-[#c8ff00] text-[#0b0b0c]"
                : "text-white/60 hover:text-white"
            }`}
          >
            Inventory ({products.length})
          </button>
        </div>

        {tab === "orders" ? (
          <div className="wp-glass-dark rounded-[24px] overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-white/5 border-b border-white/10 text-[10px] uppercase tracking-widest font-brand-mono text-white/50">
                <tr>
                  <th className="p-4">Order</th>
                  <th className="p-4">Customer</th>
                  <th className="p-4">Total</th>
                  <th className="p-4">Date</th>
                  <th className="p-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {orders.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-10 text-center text-white/45 font-brand-mono">
                      No orders recorded yet.
                    </td>
                  </tr>
                ) : (
                  orders.map((order) => (
                    <tr key={order.id} className="hover:bg-white/[0.03]">
                      <td className="p-4 font-brand-mono font-bold text-[#c8ff00]">
                        <Link href={`/orders/${order.id}`} className="hover:underline">
                          #{order.id}
                        </Link>
                      </td>
                      <td className="p-4">
                        <p className="font-semibold text-white">
                          {order.customerName}
                        </p>
                        <p className="text-xs text-white/45 font-brand-mono">
                          {order.customerEmail}
                        </p>
                      </td>
                      <td className="p-4 font-brand-mono font-bold">
                        {new Intl.NumberFormat("en-IN", {
                          style: "currency",
                          currency: order.currency ?? "USD",
                        }).format(order.totalAmount)}
                      </td>
                      <td className="p-4 text-xs text-white/50 font-brand-mono">
                        {new Date(order.createdAt).toLocaleDateString()}
                      </td>
                      <td className="p-4">
                        <select
                          value={order.status}
                          onChange={(e) =>
                            handleStatusChange(order.id, e.target.value)
                          }
                          className="h-9 px-3 rounded-lg bg-[#0b0b0c] border border-white/20 text-xs font-brand-mono text-white"
                        >
                          <option value="confirmed">confirmed</option>
                          <option value="processing">processing</option>
                          <option value="shipped">shipped</option>
                          <option value="delivered">delivered</option>
                          <option value="cancelled">cancelled</option>
                        </select>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="space-y-8">
            <form
              onSubmit={handleCreateProduct}
              className="wp-glass-dark rounded-[24px] p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
            >
              <h2 className="sm:col-span-2 lg:col-span-4 font-display text-xl font-bold">
                Deploy New Product
              </h2>
              <input
                type="text"
                required
                placeholder="Title"
                value={newTitle}
                onChange={(e) => {
                  setNewTitle(e.target.value);
                  setNewSlug(
                    e.target.value
                      .toLowerCase()
                      .replace(/[^a-z0-9]+/g, "-")
                      .replace(/^-|-$/g, "")
                  );
                }}
                className="p-2.5 bg-white/8 border border-white/15 rounded-xl text-sm text-white placeholder:text-white/40"
              />
              <input
                type="text"
                required
                placeholder="slug-name"
                value={newSlug}
                onChange={(e) => setNewSlug(e.target.value)}
                className="p-2.5 bg-white/8 border border-white/15 rounded-xl text-sm text-white font-brand-mono placeholder:text-white/40"
              />
              <select
                value={newCategory}
                onChange={(e) =>
                  setNewCategory(
                    e.target.value as
                      | "shoes"
                      | "t-shirts"
                      | "pant-shirts"
                      | "bags"
                  )
                }
                className="p-2.5 bg-[#0b0b0c] border border-white/15 rounded-xl text-sm text-white"
              >
                <option value="shoes">shoes</option>
                <option value="t-shirts">t-shirts</option>
                <option value="pant-shirts">pant-shirts</option>
                <option value="bags">bags</option>
              </select>
              <input
                type="number"
                step="0.01"
                min="1"
                required
                placeholder="Price"
                value={newPrice}
                onChange={(e) => setNewPrice(e.target.value)}
                className="p-2.5 bg-white/8 border border-white/15 rounded-xl text-sm text-white"
              />
              <input
                type="number"
                min="0"
                required
                placeholder="Stock"
                value={newStock}
                onChange={(e) => setNewStock(e.target.value)}
                className="p-2.5 bg-white/8 border border-white/15 rounded-xl text-sm text-white"
              />
              <input
                type="text"
                required
                placeholder="Sizes (S,M,L,XL)"
                value={newSizes}
                onChange={(e) => setNewSizes(e.target.value)}
                className="p-2.5 bg-white/8 border border-white/15 rounded-xl text-sm text-white"
              />
              <input
                type="text"
                required
                placeholder="Image URL"
                value={newImageUrl}
                onChange={(e) => setNewImageUrl(e.target.value)}
                className="p-2.5 bg-white/8 border border-white/15 rounded-xl text-sm text-white sm:col-span-2"
              />
              <textarea
                required
                rows={2}
                placeholder="Description (min 10 chars)"
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                className="p-2.5 bg-white/8 border border-white/15 rounded-xl text-sm text-white placeholder:text-white/40 sm:col-span-2 lg:col-span-3"
              />
              <button
                type="submit"
                disabled={creating}
                className="wp-button-acid h-11 self-end"
              >
                {creating ? "Deploying..." : "Create Product"}
              </button>
            </form>

            <div className="wp-glass-dark rounded-[24px] overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-white/5 border-b border-white/10 text-[10px] uppercase tracking-widest font-brand-mono text-white/50">
                  <tr>
                    <th className="p-4">Product</th>
                    <th className="p-4">Category</th>
                    <th className="p-4">Price</th>
                    <th className="p-4">Stock</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {products.map((product) => (
                    <tr key={product.id} className="hover:bg-white/[0.03]">
                      <td className="p-4 flex items-center gap-3">
                        <img
                          src={product.imageUrl}
                          alt={product.title}
                          className="w-10 h-10 object-cover rounded-lg border border-white/10"
                        />
                        <span className="font-semibold text-white">
                          {product.title}
                        </span>
                      </td>
                      <td className="p-4 font-brand-mono text-xs uppercase text-white/60">
                        {product.category}
                      </td>
                      <td className="p-4 font-brand-mono font-bold text-[#c8ff00]">
                        ₹{product.price.toFixed(2)}
                      </td>
                      <td className="p-4">
                        <div className="inline-flex items-center gap-2 font-brand-mono">
                          <button
                            type="button"
                            onClick={() => handleStockBump(product, -1)}
                            className="w-7 h-7 rounded-lg border border-white/20 hover:bg-white/10 cursor-pointer"
                          >
                            -
                          </button>
                          <span className="min-w-[28px] text-center">
                            {product.stock}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleStockBump(product, 5)}
                            className="w-7 h-7 rounded-lg border border-white/20 hover:bg-white/10 cursor-pointer"
                          >
                            +5
                          </button>
                        </div>
                      </td>
                      <td className="p-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(product.id)}
                          className="text-xs text-red-400 hover:underline font-brand-mono cursor-pointer"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
