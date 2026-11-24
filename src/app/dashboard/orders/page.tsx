import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { PaymentProofButton } from "@/components/dashboard/payment-proof-button";
import { getAdminPaymentProofOrders, type OrderFilter } from "@/lib/data/orders";

const filters: Array<{ key: OrderFilter; label: string }> = [
  { key: "all", label: "كل الطلبات" },
  { key: "today", label: "دوناتس النهاردة" },
  { key: "preorder", label: "حجز لبكرة" },
];

function parseFilter(value: string | undefined): OrderFilter {
  return value === "today" || value === "preorder" ? value : "all";
}

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string }>;
}) {
  const { filter } = await searchParams;
  const active = parseFilter(filter);
  return (
    <Suspense
      fallback={
        <p className="text-sm text-muted-foreground">جارٍ التحميل...</p>
      }
    >
      <AdminOrdersPage filter={active} />
    </Suspense>
  );
}

async function AdminOrdersPage({ filter }: { filter: OrderFilter }) {
  await connection();
  const orders = await getAdminPaymentProofOrders(filter);
  return (
    <main className="space-y-5" dir="rtl">
      <div>
        <h1 className="text-2xl font-bold">الطلبات</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          الطلبات وإيصالات التحويل المرفقة.
        </p>
      </div>

      <nav className="flex flex-wrap gap-2" aria-label="تصفية الطلبات">
        {filters.map((item) => (
          <Link
            key={item.key}
            href={`/dashboard/orders?filter=${item.key}`}
            aria-current={filter === item.key ? "page" : undefined}
            className={`rounded-md border px-3 py-2 text-sm font-semibold ${
              filter === item.key
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-background hover:bg-muted"
            }`}
          >
            {item.label}
          </Link>
        ))}
      </nav>

      {orders.length === 0 ? (
        <p className="rounded-lg border p-5 text-sm text-muted-foreground">
          لا توجد طلبات حاليًا.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full min-w-[760px] text-right text-sm">
            <thead className="bg-muted/50">
              <tr>
                <th className="p-3 font-semibold">رقم الطلب</th>
                <th className="p-3 font-semibold">التاريخ</th>
                <th className="p-3 font-semibold">نوع الطلب</th>
                <th className="p-3 font-semibold">تاريخ الاستلام</th>
                <th className="p-3 font-semibold">طريقة الدفع</th>
                <th className="p-3 font-semibold">الإجمالي</th>
                <th className="p-3 font-semibold">إثبات التحويل</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr className="border-t" key={order.id}>
                  <td className="p-3 font-mono">
                    <Link
                      className="text-primary hover:underline"
                      href={`/dashboard/orders/${order.id}`}
                    >
                      {order.id}
                    </Link>
                  </td>
                  <td className="p-3">
                    {new Date(order.created_at).toLocaleString("ar-EG")}
                  </td>
                  <td className="p-3">
                    {order.order_type === "preorder"
                      ? "حجز لبكرة"
                      : "دوناتس النهاردة"}
                  </td>
                  <td className="p-3" dir="ltr">
                    {order.fulfillment_date ?? "—"}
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
