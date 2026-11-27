import { Badge } from "@/components/ui/badge";
import {
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
} from "@/lib/order-format";

export function OrderTypeBadge({
  type,
  isLegacy = false,
}: {
  type: "today" | "preorder" | null;
  isLegacy?: boolean;
}) {
  if (isLegacy || !type) {
    return (
      <Badge variant="outline" className="border-amber-500/50 text-amber-700">
        طلب قديم غير مصنف
      </Badge>
    );
  }

  return type === "today" ? (
    <Badge className="bg-emerald-600 text-white">دوناتس النهاردة</Badge>
  ) : (
    <Badge variant="secondary" className="bg-amber-100 text-amber-800">
      حجز لبكرة
    </Badge>
  );
}

export function OrderStatusBadge({ status }: { status: string }) {
  const variant =
    status === "DELIVERED"
      ? "default"
      : status === "CANCELLED"
        ? "destructive"
        : ["PREPARING", "OUT_FOR_DELIVERY", "READY"].includes(status)
          ? "secondary"
          : "outline";
  return (
    <Badge variant={variant}>
      {ORDER_STATUS_LABELS[status] ?? status}
    </Badge>
  );
}

export function PaymentStatusBadge({
  method,
  status,
}: {
  method: string;
  status: string;
}) {
  const variant =
    status === "VERIFIED" || status === "PAID"
      ? "default"
      : status === "REJECTED"
        ? "destructive"
        : "outline";
  return (
    <div className="flex flex-col items-center gap-1">
      <span className="text-xs text-muted-foreground">
        {PAYMENT_METHOD_LABELS[method] ?? method}
      </span>
      <Badge variant={variant}>
        {PAYMENT_STATUS_LABELS[status] ?? status}
      </Badge>
    </div>
  );
}
