"use client";

import { useState } from "react";
import { getAdminPaymentProof } from "@/app/dashboard/orders/actions";

export function PaymentProofButton({ orderId }: { orderId: string }) {
  const [image, setImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function showProof() {
    setLoading(true);
    setError("");
    try {
      const proof = await getAdminPaymentProof(orderId);
      if (!proof) {
        setError("إيصال التحويل غير موجود.");
        return;
      }
      setImage(proof);
    } catch {
      setError("تعذر تحميل إثبات التحويل.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      {image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="max-h-28 rounded object-contain" src={image} alt="إيصال التحويل" />
      ) : (
        <button
          className="font-semibold text-primary underline underline-offset-4 disabled:opacity-50"
          type="button"
          disabled={loading}
          onClick={showProof}
        >
          {loading ? "جارٍ التحميل..." : "عرض الإيصال"}
        </button>
      )}
      {error && <p className="mt-1 text-xs text-destructive" role="alert">{error}</p>}
    </div>
  );
}
