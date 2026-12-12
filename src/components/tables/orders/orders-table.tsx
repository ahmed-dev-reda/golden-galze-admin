"use client";

import Link from "next/link";
import { Clock3, MapPin } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PaymentStatusBadge } from "@/components/dashboard/order-badges";
import { OrderAddress } from "@/components/dashboard/order-address";
import { OrderStatusControl } from "@/components/dashboard/order-status-control";
import { PostponeOrderButton } from "@/components/dashboard/postpone-order-button";
import { WhatsAppOrderButton } from "@/components/dashboard/whatsapp-order-button";
import {
  formatCurrency,
  formatOrderDate,
  type AdminOrderRow,
} from "@/lib/order-format";
import { cairoBusinessDate } from "@/lib/business-date";

type Props = {
  title: string;
  rows: AdminOrderRow[];
  total: number;
  emptyMessage: string;
  page?: number;
  totalPages?: number;
  prevHref?: string | null;
  nextHref?: string | null;
};

export default function OrdersTable({
  title,
  rows,
  total,
  emptyMessage,
  page = 1,
  totalPages = 1,
  prevHref,
  nextHref,
}: Props) {
  const today = cairoBusinessDate();
  return (
    <section className="space-y-3 rounded-xl border bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold">{title}</h2>
        </div>
        <Badge variant="secondary">{total} طلب</Badge>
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
              <TableHead>تاريخ التسليم</TableHead>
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
                  <TableCell className="ml-auto">
                    <Link
                      href={`/dashboard/orders/${order.id}`}
                      className="block max-w-[160px] ml-auto break-all font-mono text-xs font-semibold text-primary hover:underline"
                    >
                      {order.order_number || order.id}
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
                    {order.address && order.address !== "—" && (
                      <div className="mt-1 max-w-[220px]">
                        <OrderAddress address={order.address} compact />
                      </div>
                    )}
                    {order.customerLocationUrl && (
                      <a
                        href={order.customerLocationUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                      >
                        <MapPin className="size-3" aria-hidden="true" />
                        موقع العميل
                      </a>
                    )}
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
                    <PaymentStatusBadge method={order.payment_method} />
                  </TableCell>
                  <TableCell className="text-center">
                    <OrderStatusControl
                      orderId={order.id}
                      status={order.status}
                    />
                  </TableCell>

                  <TableCell>
                    <p className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Clock3 className="size-3" />
                      {formatOrderDate(order.created_at)}
                    </p>
                  </TableCell>
                  <TableCell>
                    <p className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Clock3 className="size-3" />
                      {order.deliveryDate}
                      {}
                    </p>
                  </TableCell>
                  <TableCell>
                    <div className="flex min-w-[230px] flex-col items-end gap-2">
                      <div className="flex flex-wrap items-center justify-end gap-3">
                        <WhatsAppOrderButton phone={order.customerPhone} />
                      </div>
                      {order.status !== "DELIVERED" &&
                        order.deliveryDate === today && (
                          <PostponeOrderButton
                            orderId={order.id}
                            deliveryDate={order.deliveryDate}
                          />
                        )}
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
            {prevHref && (
              <Link href={prevHref}>
                <Button type="button" size="sm" variant="outline">
                  السابق
                </Button>
              </Link>
            )}
            {nextHref && (
              <Link href={nextHref}>
                <Button type="button" size="sm" variant="outline">
                  التالي
                </Button>
              </Link>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
