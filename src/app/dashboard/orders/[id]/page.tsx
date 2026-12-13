import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { getAdminOrderDetails } from "@/lib/data/orders";
import { getAdminProducts } from "@/lib/data/products";
import {
  DATE_GROUP_LABELS,
  formatCurrency,
  formatOrderDate,
  isCancelledStatus,
  numericValue,
} from "@/lib/order-format";
import {
  OrderDateGroupBadge,
  OrderStatusBadge,
  PaymentStatusBadge,
} from "@/components/dashboard/order-badges";
import {
  OrderItemsEditor,
  type OrderItemEditorProduct,
} from "@/components/dashboard/order-items-editor";
import { OrderStatusControl } from "@/components/dashboard/order-status-control";
import { OrderAddress } from "@/components/dashboard/order-address";
import { PostponeOrderButton } from "@/components/dashboard/postpone-order-button";
import { WhatsAppOrderButton } from "@/components/dashboard/whatsapp-order-button";
import { Detail } from "@/components/dashboard/detail";
import { cairoBusinessDate } from "@/lib/business-date";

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
        <p className="text-sm text-muted-foreground">
          جارٍ تحميل تفاصيل الطلب...
        </p>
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

  const products = await getAdminProducts();
  const productOptions: OrderItemEditorProduct[] = products.map((donut) => ({
    id: donut.id,
    name: typeof donut.name === "string" ? donut.name : "منتج",
    price: numericValue(donut.price) ?? 0,
    discountPrice: numericValue(donut.discount_price),
    isAvailable: donut.is_available === true,
    todayStock: numericValue(donut.today_stock),
  }));
  const knownProductIds = new Set(productOptions.map((product) => product.id));
  for (const item of order.items) {
    if (knownProductIds.has(item.productId)) continue;
    productOptions.push({
      id: item.productId,
      name: item.name,
      price: item.unitPrice,
      discountPrice: null,
      isAvailable: false,
      todayStock: null,
      missing: true,
    });
  }

  const today = cairoBusinessDate();

  const normalizedStatus = order.status.trim().toUpperCase();
  const canEditItems =
    !isCancelledStatus(normalizedStatus) && normalizedStatus !== "DELIVERED";
  const itemLockReason = isCancelledStatus(normalizedStatus)
    ? "لا يمكن تعديل منتجات طلب ملغى."
    : normalizedStatus === "DELIVERED"
      ? "لا يمكن تعديل منتجات طلب تم توصيله."
      : undefined;

  return (
    <main className="space-y-5" dir="rtl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">تفاصيل الطلب</h1>
          <p dir="ltr" className="mt-1 font-mono text-xs text-muted-foreground">
            {order.orderNumber || order.id}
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
          <OrderDateGroupBadge group={order.dateGroup} />
          <OrderStatusBadge status={order.status} />
          <PaymentStatusBadge method={order.paymentMethod} />
        </div>
        <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Detail label="اسم العميل" value={order.customerName} />
          <Detail label="رقم الهاتف" value={order.customerPhone} />
          <Detail label="رقم بديل" value={order.alternatePhone} />
          <div className="sm:col-span-2 lg:col-span-3">
            <dt className="text-xs font-semibold text-muted-foreground">
              العنوان
            </dt>
            <dd className="mt-1 rounded-md border bg-muted/30 p-3">
              <OrderAddress address={order.address} />
            </dd>
          </div>
          <Detail
            label="موقع العميل"
            value={
              order.customerLocationUrl
                ? "افتح الموقع على خرائط Google"
                : "غير محدد"
            }
            href={order.customerLocationUrl ?? undefined}
          />
          <Detail
            label="نوع الطلب"
            value={DATE_GROUP_LABELS[order.dateGroup]}
          />
          <Detail
            label="تاريخ التسليم "
            value={order.deliveryDate ?? "غير محدد"}
          />
          <Detail
            label="تاريخ إنشاء الطلب"
            value={formatOrderDate(order.createdAt)}
          />
          <Detail
            label="المجموع الفرعي "
            value={formatCurrency(order.subtotal)}
          />
          <Detail
            label="رسوم التوصيل "
            value={formatCurrency(order.deliveryFee)}
          />
          {order.discountCode && (
            <Detail
              label={`كود الخصم (${order.discountCode})`}
              value={
                order.discountAmount > 0
                  ? `- ${formatCurrency(order.discountAmount)}`
                  : "توصيل مجاني"
              }
            />
          )}
          <Detail label="إجمالي الطلب" value={formatCurrency(order.total)} />

          <Detail label="ملاحظات" value={order.notes} />
        </dl>
        <div className="mt-5 grid gap-4 border-t pt-4 sm:grid-cols-2">
          <div>
            <p className="mb-2 text-xs font-semibold text-muted-foreground">
              تأكيد الطلب
            </p>
          </div>
          <div>
            <div className="max-w-sm space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <WhatsAppOrderButton phone={order.customerPhone} />

                {order.status !== "DELIVERED" ||
                  (order.deliveryDate === today && (
                    <PostponeOrderButton
                      orderId={order.id}
                      deliveryDate={order.deliveryDate}
                    />
                  ))}
                <OrderStatusControl orderId={order.id} status={order.status} />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-xl border bg-card p-4 sm:p-5">
        <OrderItemsEditor
          orderId={order.id}
          items={order.items.map((item) => ({
            productId: item.productId,
            name: item.name,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
          }))}
          products={productOptions}
          deliveryFee={order.deliveryFee}
          discountAmount={order.discountAmount}
          canEdit={canEditItems}
          lockReason={itemLockReason}
          stockWillChange={canEditItems && order.dateGroup === "today"}
        />
      </section>
    </main>
  );
  
}
