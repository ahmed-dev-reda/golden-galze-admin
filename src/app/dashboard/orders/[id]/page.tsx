import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { getAdminOrderDetails } from "@/lib/data/orders";
import { cairoBusinessDate } from "@/lib/business-date";
import {
  DATE_GROUP_LABELS,
  deliveryDateLabel,
  formatCurrency,
  formatOrderDate,
} from "@/lib/order-format";
import {
  OrderDateGroupBadge,
  OrderStatusBadge,
  PaymentStatusBadge,
} from "@/components/dashboard/order-badges";
import { OrderStatusControl } from "@/components/dashboard/order-status-control";
import { OrderAddress } from "@/components/dashboard/order-address";
import { PostponeOrderButton } from "@/components/dashboard/postpone-order-button";
import { WhatsAppOrderButton } from "@/components/dashboard/whatsapp-order-button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Detail } from "./detail";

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

  const tomorrowDate = cairoBusinessDate(1);
  const thirdDate = cairoBusinessDate(2);
  const postponeOptions = [
    { value: tomorrowDate, label: `بكرة – ${deliveryDateLabel(tomorrowDate)}` },
    { value: thirdDate, label: `بعد بكرة – ${deliveryDateLabel(thirdDate)}` },
  ];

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
          <PaymentStatusBadge
            method={order.paymentMethod}
            status={order.paymentStatus}
          />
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
                <PostponeOrderButton
                  orderId={order.id}
                  options={postponeOptions}
                />
                <OrderStatusControl orderId={order.id} status={order.status} />
              </div>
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
          <div className="overflow-x-auto rounded-lg border">
            <Table className="min-w-[420px] text-right text-sm">
              <TableHeader>
                <TableRow>
                  <TableHead>المنتج</TableHead>
                  <TableHead>الكمية</TableHead>
                  <TableHead>سعر القطعة</TableHead>
                  <TableHead>الإجمالي</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {order.items.map((item, index) => (
                  <TableRow key={`${item.name}-${index}`}>
                    <TableCell>{item.name}</TableCell>
                    <TableCell>{item.quantity}</TableCell>
                    <TableCell>{formatCurrency(item.unitPrice)}</TableCell>
                    <TableCell>
                      {formatCurrency(item.unitPrice * item.quantity)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </section>
    </main>
  );
}
