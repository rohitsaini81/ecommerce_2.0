"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { Provider } from "react-redux";
import { makeStore, type AppStore } from "@/store/store";
import { clearCart, setCart } from "@/store/cartSlice";
import type { AuthUserDTO, CartItemDTO } from "@/lib/types";

const CART_STORAGE_KEY = "world_peace_guest_cart_v2";

interface AuthContextValue {
  user: AuthUserDTO | null;
  loading: boolean;
  wishlistIds: number[];
  refreshAuth: (mergeGuest?: boolean) => Promise<AuthUserDTO | null>;
  logout: () => Promise<void>;
  toggleWishlist: (productId: number) => Promise<boolean>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  loading: true,
  wishlistIds: [],
  refreshAuth: async () => null,
  logout: async () => {},
  toggleWishlist: async () => false,
});

export function useAuth() {
  return useContext(AuthContext);
}

function loadGuestCart(): CartItemDTO[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveGuestCart(items: CartItemDTO[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore storage errors
  }
}

function clearGuestCart() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(CART_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

async function fetchAuthCartAndWishlist(
  store: AppStore,
  mergeGuest = false
): Promise<{ user: AuthUserDTO | null; wishlistIds: number[] }> {
  try {
    const res = await fetch("/api/auth/me", { cache: "no-store" });
    const data = await res.json();
    const nextUser: AuthUserDTO | null = data.user ?? null;

    if (nextUser) {
      const guestItems = loadGuestCart();
      if (mergeGuest && guestItems.length > 0) {
        const mergeRes = await fetch("/api/cart/merge", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            items: guestItems.map((i) => ({
              id: i.id,
              size: i.size || "One Size",
              quantity: i.quantity,
            })),
          }),
        });
        if (mergeRes.ok) {
          const merged = await mergeRes.json();
          store.dispatch(setCart(Array.isArray(merged.items) ? merged.items : []));
          clearGuestCart();
        }
      } else {
        const cartRes = await fetch("/api/cart", { cache: "no-store" });
        if (cartRes.ok) {
          const cartData = await cartRes.json();
          store.dispatch(
            setCart(Array.isArray(cartData.items) ? cartData.items : [])
          );
        }
      }

      const wishRes = await fetch("/api/wishlist", { cache: "no-store" });
      const wishData = wishRes.ok ? await wishRes.json() : { items: [] };
      const wishlistIds = Array.isArray(wishData.items)
        ? wishData.items.map((p: { id: number }) => p.id)
        : [];

      return { user: nextUser, wishlistIds };
    }

    store.dispatch(setCart(loadGuestCart()));
    return { user: null, wishlistIds: [] };
  } catch {
    store.dispatch(setCart(loadGuestCart()));
    return { user: null, wishlistIds: [] };
  }
}

function CartAndAuthSync({ children }: { children: React.ReactNode }) {
  const [store] = useState<AppStore>(() => makeStore());
  const [user, setUser] = useState<AuthUserDTO | null>(null);
  const [wishlistIds, setWishlistIds] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const isAuthenticatedRef = useRef(false);

  const refreshAuth = useCallback(
    async (mergeGuest = false) => {
      const result = await fetchAuthCartAndWishlist(store, mergeGuest);
      isAuthenticatedRef.current = Boolean(result.user);
      setUser(result.user);
      setWishlistIds(result.wishlistIds);
      setLoading(false);
      return result.user;
    },
    [store]
  );

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    isAuthenticatedRef.current = false;
    setUser(null);
    setWishlistIds([]);
    clearGuestCart();
    store.dispatch(clearCart());
  }, [store]);

  const toggleWishlist = useCallback(
    async (productId: number) => {
      if (!isAuthenticatedRef.current) {
        return false;
      }
      const alreadySaved = wishlistIds.includes(productId);
      const res = alreadySaved
        ? await fetch(`/api/wishlist/${productId}`, { method: "DELETE" })
        : await fetch("/api/wishlist", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ productId }),
          });

      if (res.ok) {
        const data = await res.json();
        const nextIds = Array.isArray(data.items)
          ? data.items.map((p: { id: number }) => p.id)
          : [];
        setWishlistIds(nextIds);
        return true;
      }
      return false;
    },
    [wishlistIds]
  );

  useEffect(() => {
    let active = true;
    fetchAuthCartAndWishlist(store, false).then((result) => {
      if (!active) return;
      isAuthenticatedRef.current = Boolean(result.user);
      setUser(result.user);
      setWishlistIds(result.wishlistIds);
      setLoading(false);
    });

    const unsubscribe = store.subscribe(() => {
      const state = store.getState();
      if (!state.cart.hydrated) return;
      // Only persist to guest localStorage when signed out (prevents user cart leaking after logout)
      if (!isAuthenticatedRef.current) {
        saveGuestCart(state.cart.items);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [store]);

  return (
    <Provider store={store}>
      <AuthContext.Provider
        value={{ user, loading, wishlistIds, refreshAuth, logout, toggleWishlist }}
      >
        {children}
      </AuthContext.Provider>
    </Provider>
  );
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  return <CartAndAuthSync>{children}</CartAndAuthSync>;
}
