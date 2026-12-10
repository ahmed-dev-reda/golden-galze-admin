"use client";

import { useCallback } from "react";
import { CircleCheck, CircleAlert, X } from "lucide-react";

import { useAppDispatch, useAppSelector } from "@/lib/store";
import {
  dismissToast,
  pushToast,
  type ToastVariant,
} from "@/lib/store/toast-slice";
import { cn } from "@/lib/utils";

/** Read toasts from the Redux store and render the notification stack. */
export function ToastProvider() {
  const items = useAppSelector((state) => state.toasts.items);
  const dispatch = useAppDispatch();

  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="pointer-events-none fixed bottom-4 left-4 z-50 flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2"
    >
      {items.map((item) => (
        <div
          key={item.id}
          role={item.variant === "error" ? "alert" : "status"}
          className={cn(
            "pointer-events-auto flex items-start gap-2 rounded-lg border bg-background p-3 text-sm shadow-lg",
            item.variant === "error"
              ? "border-destructive/40 text-destructive"
              : "border-primary/30 text-foreground",
          )}
        >
          {item.variant === "success" ? (
            <CircleCheck className="mt-0.5 size-4 shrink-0 text-primary" />
          ) : (
            <CircleAlert className="mt-0.5 size-4 shrink-0" />
          )}
          <span className="flex-1 leading-6">{item.message}</span>
          <button
            type="button"
            aria-label="إغلاق التنبيه"
            className="text-muted-foreground hover:text-foreground"
            onClick={() => dispatch(dismissToast(item.id))}
          >
            <X className="size-4" />
          </button>
        </div>
      ))}
    </div>
  );
}

export function useToast() {
  const dispatch = useAppDispatch();

  const toast = useCallback(
    (message: string, variant: ToastVariant = "success") => {
      const action = dispatch(pushToast(message, variant));
      setTimeout(() => dispatch(dismissToast(action.payload.id)), 4000);
    },
    [dispatch],
  );

  return { toast };
}
