import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { getAdminOrderDetails } from "@/lib/data/orders";
import {
  formatCurrency,
  formatOrderDate,
} from "@/lib/order-format";
import {
  OrderStatusBadge,
  OrderTypeBadge,
  PaymentStatusBadge,
} from "@/components/dashboard/order-badges";
import { OrderStatusControl } from "@/components/dashboard/order-status-control";
import { PaymentProofButton } from "@/components/dashboard/payment-proof-button";
import { PaymentVerifyButton } from "@/components/dashboard/payment-verify-button";

const orderIdPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function OrderDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <Suspense
      fallback={
        <p className="text-sm text-muted-foreground">جارٍ تحميل تفاصيل الطلب...</p>
      }
    >
      <OrderDetails id={id} />
    </Suspense>
  );
}

async function OrderDetails({ id }: { id: string }) {
  await connection();
  if (!orderIdPattern.test(id)) notFound();

  const details = await getAdminOrderDetails(id);
  if (!details) notFound();
  const { order } = details;

  return (
    <main className="space-y-5" dir="rtl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">تفاصيل الطلب</h1>
          <p dir="ltr" className="mt-1 text-left font-mono text-xs text-muted-foreground">
            {order.id}
          </p>
        </div>
        <Link
          className="text-sm font-semibold text-primary hover:underline"
          href="/dashboard/orders"
        >
          العودة للطلبات
        </Link>
      </div>

      <section className="rounded-xl border bg-card p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <OrderTypeBadge type={order.orderType} isLegacy={order.isLegacy} />
          <OrderStatusBadge status={order.status} />
          <PaymentStatusBadge
            method={order.paymentMethod}
            status={order.paymentStatus}
          />
        </div>
        <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Detail label="اسم العميل" value={order.customerName} />
          <Detail label="رقم الهاتف" value={order.customerPhone} dir="ltr" />
          <Detail label="العنوان" value={order.address} />
          <Detail label="نوع الطلب" value={
            order.orderType === "preorder"
              ? "حجز لبكرة"
              : order.orderType === "today"
                ? "دوناتس النهاردة"
                : "قديم / غير مصنف"
          } />
          <Detail
            label="تاريخ التجهيز"
            value={order.fulfillmentDate ?? "غير محدد (طلب قديم)"}
            dir="ltr"
          />
          <Detail label="تاريخ إنشاء الطلب" value={formatOrderDate(order.createdAt)} />
          <Detail label="إجمالي الطلب" value={formatCurrency(order.total)} />
          <Detail label="ملاحظات" value={order.notes} />
          <div>
            <dt className="text-xs font-semibold text-muted-foreground">إيصال التحويل</dt>
            <dd className="mt-1 text-sm">
              {order.paymentMethod === "instapay" && order.hasProof ? (
                <PaymentProofButton orderId={order.id} />
              ) : (
                "لا يوجد"
              )}
            </dd>
          </div>
        </dl>
        <div className="mt-5 grid gap-4 border-t pt-4 sm:grid-cols-2">
          <div>
            <p className="mb-2 text-xs font-semibold text-muted-foreground">
              تأكيد الدفع
            </p>
            <PaymentVerifyButton
              orderId={order.id}
              method={order.paymentMethod}
              hasProof={order.hasProof}
              status={order.paymentStatus}
            />
            {order.paymentMethod !== "instapay" && (
              <p className="mt-1 text-xs text-muted-foreground">
                الدفع عند الاستلام لا يحتاج تحققًا من إيصال.
              </p>
            )}
            {order.paymentMethod === "instapay" && !order.hasProof && (
              <p className="mt-1 text-xs text-muted-foreground">
                الزر متاح بعد رفع العميل لإثبات التحويل.
              </p>
            )}
          </div>
          <div>
            <p className="mb-2 text-xs font-semibold text-muted-foreground">
              تغيير حالة الطلب
            </p>
            <div className="max-w-sm">
              <OrderStatusControl orderId={order.id} status={order.status} />
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-xl border bg-card p-4 sm:p-5">
        <h2 className="mb-3 text-lg font-semibold">المنتجات والكميات</h2>
        {order.items.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            لا توجد منتجات مسجلة لهذا الطلب.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[420px] text-right text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="p-2 font-semibold">المنتج</th>
                  <th className="p-2 font-semibold">الكمية</th>
                  <th className="p-2 font-semibold">سعر القطعة</th>
                  <th className="p-2 font-semibold">الإجمالي</th>
                </tr>
              </thead>
              <tbody>
                {order.items.map((item, index) => (
                  <tr className="border-t" key={`${item.name}-${index}`}>
                    <td className="p-2">{item.name}</td>
                    <td className="p-2">{item.quantity}</td>
                    <td className="p-2">{formatCurrency(item.unitPrice)}</td>
                    <td className="p-2">
                      {formatCurrency(item.unitPrice * item.quantity)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}

function Detail({
  label,
  value,
  dir,
}: {
  label: string;
  value: string;
  dir?: "ltr";
}) {
  return (
    <div>
      <dt className="text-xs font-semibold text-muted-foreground">{label}</dt>
      <dd dir={dir} className={`mt-1 text-sm ${dir === "ltr" ? "text-left" : ""}`}>
        {value || "—"}
      </dd>
    </div>
  );
}
