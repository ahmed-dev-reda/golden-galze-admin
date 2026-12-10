import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

import type { Donut } from "@/components/tables/products/products-table";

type ProductsState = {
  items: Donut[];
  /** False until the server list has been copied into the store once. */
  initialized: boolean;
  editingId: string | null;
};

const initialState: ProductsState = {
  items: [],
  initialized: false,
  editingId: null,
};

const productsSlice = createSlice({
  name: "products",
  initialState,
  reducers: {
    setProducts(state, action: PayloadAction<Donut[]>) {
      state.items = action.payload;
      state.initialized = true;
    },
    addProduct(state, action: PayloadAction<Donut>) {
      state.items = [
        action.payload,
        ...state.items.filter((donut) => donut.id !== action.payload.id),
      ];
    },
    updateProduct(state, action: PayloadAction<Donut>) {
      state.items = state.items.map((donut) =>
        donut.id === action.payload.id ? action.payload : donut,
      );
      state.editingId = null;
    },
    removeProduct(state, action: PayloadAction<string>) {
      state.items = state.items.filter((donut) => donut.id !== action.payload);
    },
    restoreProduct(
      state,
      action: PayloadAction<{ product: Donut; index: number }>,
    ) {
      const { product, index } = action.payload;
      if (state.items.some((donut) => donut.id === product.id)) return;
      state.items.splice(Math.min(index, state.items.length), 0, product);
    },
    setEditingId(state, action: PayloadAction<string | null>) {
      state.editingId = action.payload;
    },
    setProductStock(
      state,
      action: PayloadAction<{ productId: string; stock: number }>,
    ) {
      const product = state.items.find(
        (donut) => donut.id === action.payload.productId,
      );
      if (product) product.today_stock = action.payload.stock;
    },
    setAllProductStocks(state, action: PayloadAction<number>) {
      state.items.forEach((donut) => {
        donut.today_stock = action.payload;
      });
    },
  },
});

export const {
  setProducts,
  addProduct,
  updateProduct,
  removeProduct,
  restoreProduct,
  setEditingId,
  setProductStock,
  setAllProductStocks,
} = productsSlice.actions;

export const productsReducer = productsSlice.reducer;
