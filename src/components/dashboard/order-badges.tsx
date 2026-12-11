import { Badge } from "@/components/ui/badge";
import {
  DATE_GROUP_LABELS,
  isCancelledStatus,
  paymentMethodLabel,
  paymentStatusLabel,
  statusLabel,
  type OrderDateGroup,
} from "@/lib/order-format";

export function OrderDateGroupBadge({ group }: { group: OrderDateGroup }) {
  if (group === "today") {
    return <Badge className="bg-emerald-600 text-white">دوناتس النهاردة</Badge>;
  }
  if (group === "tomorrow") {
    return (
      <Badge variant="secondary" className="bg-amber-100 text-amber-800">
        حجز بكرة
      </Badge>
    );
  }
  if (group === "third") {
    return (
      <Badge variant="outline" className="border-sky-500/50 text-sky-700">
        اليوم التالت
      </Badge>
    );
  }
  if (group === "delivered") {
    return (
      <Badge className="bg-emerald-700 text-white">اتسلمت</Badge>
    );
  }
  if (group === "cancelled") {
    return <Badge variant="destructive">ملغاة</Badge>;
  }
  if (group === "old") {
    return (
      <Badge variant="outline" className="border-amber-500/50 text-amber-700">
        طلب قديم / غير مصنف
      </Badge>
    );
  }
  return <Badge variant="outline">{DATE_GROUP_LABELS[group]}</Badge>;
}

export function OrderStatusBadge({ status }: { status: string }) {
  const variant =
    status === "DELIVERED"
      ? "default"
      : isCancelledStatus(status)
        ? "destructive"
        : ["PREPARING", "OUT_FOR_DELIVERY", "READY"].includes(status)
          ? "secondary"
          : "outline";
  return <Badge variant={variant}>{statusLabel(status)}</Badge>;
}

export function PaymentStatusBadge({
  method,
  status = "",
}: {
  method: string;
  status?: string;
}) {
  const normalizedStatus = status.trim().toUpperCase();
  const statusVariant =
    normalizedStatus === "REJECTED"
      ? "destructive"
      : normalizedStatus === "VERIFIED" || normalizedStatus === "PAID"
        ? "default"
        : normalizedStatus === "PENDING_VERIFICATION"
          ? "secondary"
          : "outline";

  return (
    <div className="flex flex-col items-center gap-1">
      <Badge variant={method === "instapay" ? "secondary" : "outline"}>
        {paymentMethodLabel(method)}
      </Badge>
      <Badge variant={statusVariant}>{paymentStatusLabel(status)}</Badge>
    </div>
  );
}
