import { Suspense } from "react";
import { connection } from "next/server";
import { PaymentProofButton } from "@/components/dashboard/payment-proof-button";
import { getAdminPaymentProofOrders } from "@/lib/data/orders";

export default function OrdersPage() {
  return (
    <Suspense
      fallback={
        <p className="text-sm text-muted-foreground">جارٍ التحميل...</p>
      }
    >
      <AdminOrdersPage />
    </Suspense>
  );
}

async function AdminOrdersPage() {
  await connection();
  const orders = await getAdminPaymentProofOrders();
  return (
    <main className="space-y-5" dir="rtl">
      <div>
        <h1 className="text-2xl font-bold">الطلبات</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          الطلبات وإيصالات التحويل المرفقة.
        </p>
      </div>
      {orders.length === 0 ? (
        <p className="rounded-lg border p-5 text-sm text-muted-foreground">
          لا توجد طلبات حاليًا.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full min-w-[640px] text-right text-sm">
            <thead className="bg-muted/50">
              <tr>
                <th className="p-3 font-semibold">رقم الطلب</th>
                <th className="p-3 font-semibold">التاريخ</th>
                <th className="p-3 font-semibold">طريقة الدفع</th>
                <th className="p-3 font-semibold">الإجمالي</th>
                <th className="p-3 font-semibold">إثبات التحويل</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr className="border-t" key={order.id}>
                  <td className="p-3 font-mono">{order.id}</td>
                  <td className="p-3">
                    {new Date(order.created_at).toLocaleString("ar-EG")}
                  </td>
                  <td className="p-3">
                    {order.payment_method === "instapay"
                      ? "InstaPay"
                      : "الدفع عند الاستلام"}
                  </td>
                  <td className="p-3">
                    {new Intl.NumberFormat("ar-EG", {
                      style: "currency",
                      currency: "EGP",
                    }).format(Number(order.total))}
                  </td>
                  <td className="p-3">
                    {order.payment_proof ? (
                      <PaymentProofButton orderId={order.id} />
                    ) : (
                      <span className="text-muted-foreground">لا يوجد</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
