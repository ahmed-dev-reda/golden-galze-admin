import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export type ToastVariant = "success" | "error";
export type ToastItem = { id: number; message: string; variant: ToastVariant };

type ToastState = {
  items: ToastItem[];
};

const initialState: ToastState = {
  items: [],
};

// Toasts are only pushed from client event handlers, so a module counter is
// enough for stable keys and avoids `Math.random()` during prerendering.
let nextToastId = 0;

const toastSlice = createSlice({
  name: "toasts",
  initialState,
  reducers: {
    pushToast: {
      reducer(state, action: PayloadAction<ToastItem>) {
        state.items.push(action.payload);
      },
      prepare(message: string, variant: ToastVariant = "success") {
        nextToastId += 1;
        return {
          payload: {
            id: nextToastId,
            message,
            variant,
          } satisfies ToastItem,
        };
      },
    },
    dismissToast(state, action: PayloadAction<number>) {
      state.items = state.items.filter((item) => item.id !== action.payload);
    },
  },
});

export const { pushToast, dismissToast } = toastSlice.actions;

export const toastReducer = toastSlice.reducer;
