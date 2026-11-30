"use client";

import Link from "next/link";
import { ChevronLeft, ChevronRight, Clock3 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  OrderStatusBadge,
  PaymentStatusBadge,
} from "@/components/dashboard/order-badges";
import { OrderStatusControl } from "@/components/dashboard/order-status-control";
import {
  formatCurrency,
  formatOrderDate,
  type AdminOrderRow,
} from "@/lib/order-format";

type Props = {
  title: string;

  rows: AdminOrderRow[];
  total: number;
  page: number;
  totalPages: number;
  prevHref: string | null;
  nextHref: string | null;
  emptyMessage: string;
};

export default function OrdersTable({
  title,

  rows,
  total,
  page,
  totalPages,
  prevHref,
  nextHref,
  emptyMessage,
}: Props) {
  return (
    <section className="space-y-3 rounded-xl border bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold">{title}</h2>
        </div>
        <span className="rounded-full bg-muted px-3 py-1 text-xs font-semibold">
          {total} طلب
        </span>
      </div>

      <div className="overflow-x-auto rounded-lg border">
        <Table className="min-w-[1080px] text-right text-sm">
          <TableHeader>
            <TableRow>
              <TableHead>رقم الطلب</TableHead>
              <TableHead>العميل</TableHead>
              <TableHead>المنتجات والكميات</TableHead>
              <TableHead className="text-center">الإجمالي</TableHead>
              <TableHead className="text-center">الدفع</TableHead>
              <TableHead className="text-center">حالة الطلب</TableHead>

              <TableHead>تاريخ الطلب</TableHead>
              <TableHead className="text-left">الإجراءات</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={9}
                  className="h-28 text-center text-muted-foreground"
                >
                  {emptyMessage}
                </TableCell>
              </TableRow>
            ) : (
              rows.map((order) => (
                <TableRow key={order.id}>
                  <TableCell dir="ltr" className="text-left">
                    <Link
                      href={`/dashboard/orders/${order.id}`}
                      className="block max-w-[160px] break-all font-mono text-xs font-semibold text-primary hover:underline"
                    >
                      {order.orderNumber || order.id}
                    </Link>
                  </TableCell>
                  <TableCell>
                    <p className="font-medium">{order.customerName}</p>
                    <p
                      dir="ltr"
                      className="text-left text-xs text-muted-foreground"
                    >
                      {order.customerPhone}
                    </p>
                  </TableCell>
                  <TableCell>
                    {order.items.length === 0 ? (
                      <span className="text-muted-foreground">—</span>
                    ) : (
                      <ul className="space-y-0.5 text-xs">
                        {order.items.slice(0, 3).map((item, index) => (
                          <li key={`${item.name}-${index}`}>
                            {item.name} × {item.quantity}
                          </li>
                        ))}
                        {order.items.length > 3 && (
                          <li className="text-muted-foreground">
                            +{order.items.length - 3} منتجات أخرى
                          </li>
                        )}
                      </ul>
                    )}
                  </TableCell>
                  <TableCell className="text-center font-semibold">
                    {formatCurrency(order.total)}
                  </TableCell>
                  <TableCell>
                    <PaymentStatusBadge
                      method={order.paymentMethod}
                      status={order.paymentStatus}
                    />
                  </TableCell>
                  <TableCell className="text-center">
                    <OrderStatusBadge status={order.status} />
                  </TableCell>

                  <TableCell>
                    <p className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Clock3 className="size-3" />
                      {formatOrderDate(order.createdAt)}
                    </p>
                  </TableCell>
                  <TableCell>
                    <div className="flex min-w-[230px] flex-col items-end gap-2">
                      <OrderStatusControl
                        orderId={order.id}
                        status={order.status}
                      />
                      <div className="flex flex-wrap items-center justify-end gap-3">
                        <Link
                          href={`/dashboard/orders/${order.id}`}
                          className="text-xs font-semibold text-primary hover:underline"
                        >
                          التفاصيل
                        </Link>
                      </div>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {totalPages > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-muted-foreground">
            الصفحة {page} من {totalPages}
          </p>
          <div className="flex gap-2">
            {prevHref ? (
              <Link href={prevHref} aria-label="الصفحة السابقة">
                <Button size="sm" variant="outline" disabled={!prevHref}>
                  <ChevronRight className="size-4" />
                  السابق
                </Button>
              </Link>
            ) : null}
            {nextHref ? (
              <Link href={nextHref} aria-label="الصفحة التالية">
                <Button size="sm" variant="outline" disabled={!nextHref}>
                  التالي
                  <ChevronLeft className="size-4" />
                </Button>
              </Link>
            ) : null}
          </div>
        </div>
      )}
    </section>
  );
}
