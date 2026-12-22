import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { CartItemDTO } from "@/lib/types";

interface CartState {
  items: CartItemDTO[];
  hydrated: boolean;
}

const initialState: CartState = {
  items: [],
  hydrated: false,
};

function matches(item: CartItemDTO, id: number, size: string) {
  return item.id === id && (item.size || "One Size") === (size || "One Size");
}

const cartSlice = createSlice({
  name: "cart",
  initialState,
  reducers: {
    setCart: (state, action: PayloadAction<CartItemDTO[]>) => {
      state.items = action.payload;
      state.hydrated = true;
    },
    addToCart: (
      state,
      action: PayloadAction<
        Omit<CartItemDTO, "quantity" | "size"> & { quantity?: number; size?: string }
      >
    ) => {
      const item = action.payload;
      const size = item.size || "One Size";
      const qtyToAdd = item.quantity && item.quantity > 0 ? item.quantity : 1;
      const existingItem = state.items.find((i) => matches(i, item.id, size));

      if (existingItem) {
        existingItem.quantity += qtyToAdd;
      } else {
        state.items.push({
          id: item.id,
          title: item.title,
          category: item.category,
          price: item.price,
          imageUrl: item.imageUrl,
          size,
          quantity: qtyToAdd,
        });
      }
    },
    removeFromCart: (
      state,
      action: PayloadAction<{ id: number; size: string }>
    ) => {
      state.items = state.items.filter(
        (item) => !matches(item, action.payload.id, action.payload.size)
      );
    },
    increaseQty: (
      state,
      action: PayloadAction<{ id: number; size: string }>
    ) => {
      const item = state.items.find((i) =>
        matches(i, action.payload.id, action.payload.size)
      );
      if (item) {
        item.quantity += 1;
      }
    },
    decreaseQty: (
      state,
      action: PayloadAction<{ id: number; size: string }>
    ) => {
      const item = state.items.find((i) =>
        matches(i, action.payload.id, action.payload.size)
      );
      if (item && item.quantity > 1) {
        item.quantity -= 1;
      } else if (item && item.quantity === 1) {
        state.items = state.items.filter(
          (i) => !matches(i, action.payload.id, action.payload.size)
        );
      }
    },
    clearCart: (state) => {
      state.items = [];
    },
  },
});

export const {
  setCart,
  addToCart,
  removeFromCart,
  increaseQty,
  decreaseQty,
  clearCart,
} = cartSlice.actions;

export default cartSlice.reducer;
