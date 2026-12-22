"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useAuth } from "@/components/StoreProvider";
import type { OrderDTO, ProductDTO } from "@/lib/types";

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
  const [newCategory, setNewCategory] = useState<"shoes" | "t-shirts" | "pant-shirts" | "bags">("shoes");
  const [newPrice, setNewPrice] = useState("79.00");
  const [newStock, setNewStock] = useState("20");
  const [newSizes, setNewSizes] = useState("S,M,L,XL");
  const [newImageUrl, setNewImageUrl] = useState("/images/collections/tshirt.jpg");
  const [newDescription, setNewDescription] = useState("");
  const [creating, setCreating] = useState(false);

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
      <main className="max-w-6xl mx-auto px-6 py-20 text-center font-brand-mono text-neutral-500">
        Loading admin console...
      </main>
    );
  }

  if (!user || user.role !== "admin") {
    return (
      <main className="max-w-lg mx-auto px-6 py-20 text-center">
        <div className="bg-white rounded-2xl wp-box-shadow p-10">
          <h1 className="text-2xl font-bold font-brand-mono">
            Admin Access Required
          </h1>
          <p className="text-neutral-600 mt-3 text-sm">
            Sign in with an administrator account (demo: admin@worldpeace.shop /
            admin123).
          </p>
          <Link href="/login?next=/admin" className="wp-button mt-6">
            Sign In
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-7xl mx-auto px-6 py-10 space-y-8">
      <div>
        <p className="text-xs uppercase tracking-widest text-neutral-500 font-brand-mono">
          Store Management
        </p>
        <h1 className="text-3xl font-bold font-brand-mono mt-1">
          Admin Dashboard
        </h1>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
          {error}
        </div>
      )}

      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          {[
            { label: "Revenue", value: stats.revenueByCurrency.map(r => `${r.currency} ${r.amount.toFixed(2)}`).join(" / ") || "INR 0.00" },
            { label: "Orders", value: String(stats.orderCount) },
            { label: "Products", value: String(stats.productCount) },
            { label: "Customers", value: String(stats.customerCount) },
            { label: "Subscribers", value: String(stats.subscriberCount) },
          ].map((kpi) => (
            <div
              key={kpi.label}
              className="bg-white rounded-xl wp-box-shadow p-5"
            >
              <p className="text-xs uppercase tracking-wider text-neutral-500 font-brand-mono">
                {kpi.label}
              </p>
              <p className="text-2xl font-bold font-brand-mono mt-1">
                {kpi.value}
              </p>
            </div>
          ))}
        </div>
      )}

      <div className="flex gap-2 border-b border-neutral-200">
        <button
          type="button"
          onClick={() => setTab("orders")}
          className={`px-5 py-3 text-sm font-bold font-brand-mono cursor-pointer border-b-2 ${
            tab === "orders"
              ? "border-black text-black"
              : "border-transparent text-neutral-500"
          }`}
        >
          Orders ({orders.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("products")}
          className={`px-5 py-3 text-sm font-bold font-brand-mono cursor-pointer border-b-2 ${
            tab === "products"
              ? "border-black text-black"
              : "border-transparent text-neutral-500"
          }`}
        >
          Inventory ({products.length})
        </button>
      </div>

      {tab === "orders" ? (
        <div className="bg-white rounded-2xl wp-box-shadow overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-neutral-50 border-b border-neutral-200 text-xs uppercase font-brand-mono text-neutral-600">
              <tr>
                <th className="p-4">Order</th>
                <th className="p-4">Customer</th>
                <th className="p-4">Total</th>
                <th className="p-4">Date</th>
                <th className="p-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {orders.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-neutral-500">
                    No orders yet.
                  </td>
                </tr>
              ) : (
                orders.map((order) => (
                  <tr key={order.id}>
                    <td className="p-4 font-brand-mono font-bold">
                      <Link href={`/orders/${order.id}`} className="underline">
                        #{order.id}
                      </Link>
                    </td>
                    <td className="p-4">
                      <p className="font-semibold">{order.customerName}</p>
                      <p className="text-xs text-neutral-500">
                        {order.customerEmail}
                      </p>
                    </td>
                    <td className="p-4 font-brand-mono font-bold">
                      {new Intl.NumberFormat("en-IN", { style: "currency", currency: order.currency ?? "USD" }).format(order.totalAmount)}
                    </td>
                    <td className="p-4 text-xs text-neutral-500 font-brand-mono">
                      {new Date(order.createdAt).toLocaleDateString()}
                    </td>
                    <td className="p-4">
                      <select
                        value={order.status}
                        onChange={(e) =>
                          handleStatusChange(order.id, e.target.value)
                        }
                        className="h-9 px-2 rounded border border-neutral-300 text-xs font-brand-mono"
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
            className="bg-white rounded-2xl wp-box-shadow p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
          >
            <h2 className="sm:col-span-2 lg:col-span-4 text-lg font-bold font-brand-mono">
              Add New Product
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
              className="p-2.5 border border-neutral-300 rounded-lg text-sm"
            />
            <input
              type="text"
              required
              placeholder="slug-name"
              value={newSlug}
              onChange={(e) => setNewSlug(e.target.value)}
              className="p-2.5 border border-neutral-300 rounded-lg text-sm font-brand-mono"
            />
            <select
              value={newCategory}
              onChange={(e) =>
                setNewCategory(
                  e.target.value as "shoes" | "t-shirts" | "pant-shirts" | "bags"
                )
              }
              className="p-2.5 border border-neutral-300 rounded-lg text-sm"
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
              className="p-2.5 border border-neutral-300 rounded-lg text-sm"
            />
            <input
              type="number"
              min="0"
              required
              placeholder="Stock"
              value={newStock}
              onChange={(e) => setNewStock(e.target.value)}
              className="p-2.5 border border-neutral-300 rounded-lg text-sm"
            />
            <input
              type="text"
              required
              placeholder="Sizes (S,M,L,XL)"
              value={newSizes}
              onChange={(e) => setNewSizes(e.target.value)}
              className="p-2.5 border border-neutral-300 rounded-lg text-sm"
            />
            <input
              type="text"
              required
              placeholder="Image URL"
              value={newImageUrl}
              onChange={(e) => setNewImageUrl(e.target.value)}
              className="p-2.5 border border-neutral-300 rounded-lg text-sm sm:col-span-2"
            />
            <textarea
              required
              rows={2}
              placeholder="Description (min 10 chars)"
              value={newDescription}
              onChange={(e) => setNewDescription(e.target.value)}
              className="p-2.5 border border-neutral-300 rounded-lg text-sm sm:col-span-2 lg:col-span-3"
            />
            <button
              type="submit"
              disabled={creating}
              className="h-11 rounded-lg bg-black text-white font-brand-mono font-bold text-sm hover:bg-neutral-800 cursor-pointer self-end"
            >
              {creating ? "Creating..." : "Create Product"}
            </button>
          </form>

          <div className="bg-white rounded-2xl wp-box-shadow overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-neutral-50 border-b border-neutral-200 text-xs uppercase font-brand-mono text-neutral-600">
                <tr>
                  <th className="p-4">Product</th>
                  <th className="p-4">Category</th>
                  <th className="p-4">Price</th>
                  <th className="p-4">Stock</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {products.map((product) => (
                  <tr key={product.id}>
                    <td className="p-4 flex items-center gap-3">
                      <img
                        src={product.imageUrl}
                        alt={product.title}
                        className="w-10 h-10 object-cover rounded"
                      />
                      <span className="font-semibold">{product.title}</span>
                    </td>
                    <td className="p-4 font-brand-mono text-xs uppercase">
                      {product.category}
                    </td>
                    <td className="p-4 font-brand-mono">
                      ₹{product.price.toFixed(2)}
                    </td>
                    <td className="p-4">
                      <div className="inline-flex items-center gap-2 font-brand-mono">
                        <button
                          type="button"
                          onClick={() => handleStockBump(product, -1)}
                          className="w-6 h-6 rounded border border-neutral-300 cursor-pointer"
                        >
                          -
                        </button>
                        <span className="min-w-[28px] text-center">
                          {product.stock}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleStockBump(product, 5)}
                          className="w-6 h-6 rounded border border-neutral-300 cursor-pointer"
                        >
                          +5
                        </button>
                      </div>
                    </td>
                    <td className="p-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleDeleteProduct(product.id)}
                        className="text-xs text-red-600 hover:underline font-brand-mono cursor-pointer"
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
    </main>
  );
}
