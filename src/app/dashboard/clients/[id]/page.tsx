import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { getAdminCustomer } from "@/lib/data/customers";
import { getAdminCustomerOrders } from "@/lib/data/orders";
import {
  deliveryDateLabel,
  formatCurrency,
  formatOrderDate,
  isActiveStatus,
  isCancelledStatus,
  paymentStatusLabel,
} from "@/lib/order-format";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/dashboard/order-badges";
import { OrderAddress } from "@/components/dashboard/order-address";
import { Detail } from "@/components/dashboard/detail";
import { WhatsAppOrderButton } from "@/components/dashboard/whatsapp-order-button";
import ClientsTableActions from "@/components/tables/clients/clients-table-actions";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const customerIdPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function ClientDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <Suspense
      fallback={
        <p className="text-sm text-muted-foreground">
          جارٍ تحميل ملف العميل...
        </p>
      }
    >
      <ClientDetails id={id} />
    </Suspense>
  );
}

function textOf(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : "";
}

async function ClientDetails({ id }: { id: string }) {
  await connection();
  if (!customerIdPattern.test(id)) notFound();

  const [data, orders] = await Promise.all([
    getAdminCustomer(id),
    getAdminCustomerOrders(id),
  ]);
  if (!data) notFound();

  const customer = {
    id: typeof data.id === "string" ? data.id : id,
    name: textOf(data.name) || "—",
    phone: textOf(data.phone) || "—",
    alternate_phone: textOf(data.alternate_phone) || null,
    address: textOf(data.address) || null,
    is_blocked: data.is_blocked === true,
    created_at: textOf(data.created_at),
  };

  const activeOrders = orders.filter((order) =>
    isActiveStatus(order.status),
  ).length;
  const cancelledOrders = orders.filter((order) =>
    isCancelledStatus(order.status),
  ).length;
  const totalSpent = orders
    .filter((order) => !isCancelledStatus(order.status))
    .reduce((sum, order) => sum + order.total, 0);
  const lastOrderAt = orders[0]?.createdAt ?? "";

  return (
    <main className="space-y-5" dir="rtl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">ملف العميل</h1>
          <p className="mt-1 text-sm text-muted-foreground">{customer.name}</p>
        </div>
        <Link
          className="text-sm font-semibold text-primary hover:underline"
          href="/dashboard/clients"
        >
          العودة للعملاء
        </Link>
      </div>

      <section className="rounded-xl border bg-card p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={customer.is_blocked ? "destructive" : "secondary"}>
              {customer.is_blocked ? "محظور" : "نشط"}
            </Badge>
            <span dir="ltr" className="font-mono text-xs text-muted-foreground">
              {customer.id}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <WhatsAppOrderButton phone={customer.phone} />
            <ClientsTableActions customer={customer} />
          </div>
        </div>

        <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Detail label="اسم العميل" value={customer.name} />
          <Detail label="رقم الهاتف" value={customer.phone} dir="ltr" />
          <Detail
            label="رقم بديل"
            value={customer.alternate_phone ?? "—"}
            dir="ltr"
          />
          <Detail
            label="حالة العميل"
            value={customer.is_blocked ? "محظور" : "نشط"}
          />
          <Detail
            label="تاريخ التسجيل"
            value={formatOrderDate(customer.created_at)}
          />
          <Detail
            label="آخر طلب"
            value={formatOrderDate(lastOrderAt)}
          />
          <div className="sm:col-span-2 lg:col-span-3">
            <dt className="text-xs font-semibold text-muted-foreground">
              العنوان
            </dt>
            <dd className="mt-1 rounded-md border bg-muted/30 p-3">
              <OrderAddress address={customer.address ?? ""} />
            </dd>
          </div>
        </dl>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="إجمالي الطلبات" value={String(orders.length)} />
        <Stat label="طلبات نشطة" value={String(activeOrders)} />
        <Stat label="طلبات ملغاة" value={String(cancelledOrders)} />
        <Stat label="إجمالي المشتريات" value={formatCurrency(totalSpent)} />
      </section>

      <section className="rounded-xl border bg-card p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">سجل الطلبات</h2>
          <Badge variant="secondary">{orders.length} طلب</Badge>
        </div>

        {orders.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            لا توجد طلبات لهذا العميل حتى الآن.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-lg border">
            <Table className="min-w-[820px] text-right text-sm">
              <TableHeader>
                <TableRow>
                  <TableHead>رقم الطلب</TableHead>
                  <TableHead>تاريخ الطلب</TableHead>
                  <TableHead>تاريخ التسليم</TableHead>
                  <TableHead>الحالة</TableHead>
                  <TableHead>الدفع</TableHead>
                  <TableHead>المنتجات</TableHead>
                  <TableHead>الإجمالي</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders.map((order) => {
                  const itemsSummary =
                    order.items
                      .map((item) => `${item.name} ×${item.quantity}`)
                      .join("، ") || "—";

                  return (
                    <TableRow key={order.id}>
                      <TableCell>
                        <Link
                          href={`/dashboard/orders/${order.id}`}
                          dir="ltr"
                          className="font-mono text-xs font-semibold text-primary hover:underline"
                        >
                          {order.orderNumber || order.id}
                        </Link>
                      </TableCell>
                      <TableCell>{formatOrderDate(order.createdAt)}</TableCell>
                      <TableCell>
                        {order.deliveryDate
                          ? deliveryDateLabel(order.deliveryDate)
                          : "غير محدد"}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col items-start gap-1">
                          <OrderStatusBadge status={order.status} />
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col items-start gap-1">
                          <PaymentStatusBadge method={order.paymentMethod} />
                          <span className="text-xs text-muted-foreground">
                            {paymentStatusLabel(order.paymentStatus)}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span
                          className="block max-w-[220px] truncate"
                          title={itemsSummary}
                        >
                          {itemsSummary}
                        </span>
                      </TableCell>
                      <TableCell className="font-semibold">
                        {formatCurrency(order.total)}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </section>
    </main>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border bg-card p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 text-xl font-bold">{value}</p>
    </div>
  );
}
