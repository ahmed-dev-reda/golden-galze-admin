import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import {
  getAdminOrderDetails,
  getAdminOrderProductNames,
} from "@/lib/data/orders";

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

  const { order, items } = details;
  const productIds = items
    .map((item: Record<string, unknown>) =>
      typeof item.product_id === "string"
        ? item.product_id
        : typeof item.donut_id === "string"
          ? item.donut_id
          : null,
    )
    .filter((value): value is string => value !== null);
  const names = await getAdminOrderProductNames(productIds);

  const orderType = order.order_type === "preorder" ? "حجز لبكرة" : "دوناتس النهاردة";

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

      <section className="rounded-lg border p-4 sm:p-5">
        <h2 className="mb-4 text-lg font-semibold">بيانات الطلب</h2>
        <dl className="grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-xs font-semibold text-muted-foreground">نوع الطلب</dt>
            <dd className="mt-1 text-sm font-semibold">{orderType}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold text-muted-foreground">تاريخ الاستلام</dt>
            <dd dir="ltr" className="mt-1 text-left text-sm">
              {order.fulfillment_date ?? "—"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold text-muted-foreground">تاريخ الطلب</dt>
            <dd className="mt-1 text-sm">
              {new Date(order.created_at).toLocaleString("ar-EG")}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold text-muted-foreground">الإجمالي</dt>
            <dd className="mt-1 text-sm">
              {new Intl.NumberFormat("ar-EG", {
                style: "currency",
                currency: "EGP",
              }).format(Number(order.total ?? 0))}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold text-muted-foreground">العنوان</dt>
            <dd className="mt-1 text-sm leading-7">{order.address ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold text-muted-foreground">ملاحظات</dt>
            <dd className="mt-1 text-sm leading-7">{order.notes ?? "—"}</dd>
          </div>
        </dl>
      </section>

      <section className="rounded-lg border p-4 sm:p-5">
        <h2 className="mb-3 text-lg font-semibold">المنتجات والكميات</h2>
        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground">لا توجد منتجات مسجلة لهذا الطلب.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="p-2 font-semibold">المنتج</th>
                  <th className="p-2 font-semibold">الكمية</th>
                  <th className="p-2 font-semibold">سعر القطعة</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item: Record<string, unknown>, index: number) => {
                  const productId =
                    typeof item.product_id === "string"
                      ? item.product_id
                      : typeof item.donut_id === "string"
                        ? item.donut_id
                        : "";
                  return (
                    <tr className="border-t" key={`${productId}-${index}`}>
                      <td className="p-2">
                        {names.get(productId) ?? "منتج محذوف"}
                      </td>
                      <td className="p-2">{String(item.quantity ?? "—")}</td>
                      <td className="p-2">
                        {new Intl.NumberFormat("ar-EG", {
                          style: "currency",
                          currency: "EGP",
                        }).format(Number(item.unit_price ?? 0))}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
