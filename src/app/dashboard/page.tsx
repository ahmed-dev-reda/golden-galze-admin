import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import {
  CalendarClock,
  CheckCircle2,
  CircleAlert,
  Clock3,
  DollarSign,
  MapPin,
  PackageOpen,
  ShoppingBag,
  Wallet,
} from "lucide-react";

import InfoCard from "@/components/general/info-card";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { OrderDateGroupBadge } from "@/components/dashboard/order-badges";
import { OrderAddress } from "@/components/dashboard/order-address";
import { requireAdmin } from "@/lib/auth/admin";
import { getAdminDashboardData } from "@/lib/data/orders";
import { formatCurrency, formatOrderDate } from "@/lib/order-format";

export default function Dashboard() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <AdminDashboard />
    </Suspense>
  );
}

async function AdminDashboard() {
  await connection();
  await requireAdmin();
  const data = await getAdminDashboardData();

  return (
    <main className="space-y-6" dir="rtl">
      <div>
        <h1 className="text-2xl font-bold">لوحة التحكم</h1>
      </div>

      <section
        aria-label="مؤشرات اليوم"
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <InfoCard
          title="قيمة طلبات اليوم"
          icon={DollarSign}
          value={formatCurrency(data.todaySales)}
        />
        <InfoCard
          title="طلبات اليوم"
          icon={ShoppingBag}
          value={data.todayOrdersCount}
        />
        <InfoCard
          title="حجوزات الغد"
          icon={CalendarClock}
          value={data.tomorrowOrdersCount}
        />
        <InfoCard
          title="قيد التنفيذ"
          icon={Clock3}
          value={data.activeOrdersCount}
        />
      </section>

      <section
        aria-label="مؤشرات إضافية"
        className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
      >
        <MiniStat
          title="الطلبات المكتملة"
          value={data.completedOrdersCount}
          icon={CheckCircle2}
        />
        <MiniStat
          title="إجمالي قيمة الطلبات"
          value={formatCurrency(data.totalRevenue)}
          icon={Wallet}
        />
        <MiniStat
          title="نفد مخزونها اليوم"
          value={data.outOfStockCount}
          icon={PackageOpen}
          alert={data.outOfStockCount > 0}
        />
        <MiniStat
          title="لم يُحدد مخزونها"
          value={data.unsetStockCount}
          icon={CircleAlert}
          alert={data.unsetStockCount > 0}
        />
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">مخزون اليوم</CardTitle>
            <CardDescription>
              هو الكمية المتبقية الفعلية بعد خصم طلبات اليوم.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {data.products.length === 0 ? (
              <EmptySection message="لا توجد منتجات لعرض مخزونها." />
            ) : (
              <div className="max-h-96 overflow-auto rounded-lg border">
                <Table className="min-w-[480px] text-right text-sm">
                  <TableHeader>
                    <TableRow>
                      <TableHead>الدونات</TableHead>
                      <TableHead className="text-center">المحدد</TableHead>
                      <TableHead className="text-center">المباع</TableHead>
                      <TableHead className="text-center">المتبقي</TableHead>
                      <TableHead className="text-center">الحالة</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.products.map((product) => (
                      <TableRow key={product.id}>
                        <TableCell className="font-medium">
                          <Link
                            href="/dashboard/products"
                            className="hover:text-primary hover:underline"
                          >
                            {product.name}
                          </Link>
                        </TableCell>
                        <TableCell className="text-center">
                          {product.remaining === null
                            ? "—"
                            : product.remaining + product.soldToday}
                        </TableCell>
                        <TableCell className="text-center">
                          {product.soldToday}
                        </TableCell>
                        <TableCell className="text-center font-semibold">
                          {product.remaining ?? "—"}
                        </TableCell>
                        <TableCell className="text-center">
                          {product.remaining === null ? (
                            <Badge
                              variant="outline"
                              className="border-amber-500/60 text-amber-700"
                            >
                              لم يُحدد
                            </Badge>
                          ) : product.remaining === 0 ? (
                            <Badge variant="destructive">نفدت</Badge>
                          ) : (
                            <Badge variant="secondary">متوفر</Badge>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-5">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">آخر الطلبات</CardTitle>
              <CardDescription>
                أحدث الطلبات وأسرع طريقة للوصول إليها.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <OrderList
                orders={data.recentOrders}
                emptyMessage="لا توجد طلبات حتى الآن."
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">حجوزات الغد</CardTitle>
              <CardDescription>
                موعد التسليم <span dir="ltr">{data.tomorrowDate}</span> — غير
                محسوبة ضمن مبيعات اليوم.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <OrderList
                orders={data.tomorrowOrders}
                emptyMessage="لا توجد حجوزات للغد."
                showFulfillment
              />
            </CardContent>
          </Card>
        </div>
      </div>
    </main>
  );
}

function MiniStat({
  title,
  value,
  icon: Icon,
  hint,
  alert = false,
}: {
  title: string;
  value: number | string;
  icon: typeof Clock3;
  hint?: string;
  alert?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border bg-card p-3">
      <div>
        <p className="text-xs text-muted-foreground">{title}</p>
        <p className="text-lg font-bold">{value}</p>
        {hint && <p className="text-[11px] text-muted-foreground">{hint}</p>}
      </div>
      <Icon
        className={alert ? "size-5 text-destructive" : "size-5 text-primary"}
      />
    </div>
  );
}

function OrderList({
  orders,
  emptyMessage,
  showFulfillment = false,
}: {
  orders: Awaited<ReturnType<typeof getAdminDashboardData>>["recentOrders"];
  emptyMessage: string;
  showFulfillment?: boolean;
}) {
  if (orders.length === 0) return <EmptySection message={emptyMessage} />;

  return (
    <ul className="divide-y">
      {orders.map((order) => (
        <li
          key={order.id}
          className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0"
        >
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={`/dashboard/orders/${order.id}`}
                className="font-mono text-xs font-semibold text-primary hover:underline"
              >
                {order.id.slice(0, 8)}
              </Link>
              <span className="text-sm font-medium">{order.customerName}</span>
              <OrderDateGroupBadge group={order.dateGroup} />
            </div>
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
              <span>
                {formatOrderDate(order.createdAt)}
                {showFulfillment && ` · التسليم: ${order.deliveryDate ?? "—"}`}
              </span>
              {order.customerLocationUrl && (
                <a
                  href={order.customerLocationUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
                >
                  <MapPin className="size-3" aria-hidden="true" />
                  موقع العميل
                </a>
              )}
            </p>
           
          </div>
          <span className="text-sm font-semibold">
            {formatCurrency(order.total)}
          </span>
        </li>
      ))}
    </ul>
  );
}

function EmptySection({ message }: { message: string }) {
  return (
    <div className="flex min-h-24 items-center justify-center rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">
      {message}
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <main className="space-y-6" dir="rtl">
      <div className="space-y-2">
        <Skeleton className="h-8 w-44" />
        <Skeleton className="h-4 w-80" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <Card key={index}>
            <CardHeader>
              <Skeleton className="h-5 w-28" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-7 w-24" />
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        {Array.from({ length: 2 }, (_, index) => (
          <Card key={index}>
            <CardHeader>
              <Skeleton className="h-5 w-32" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-40 w-full" />
            </CardContent>
          </Card>
        ))}
      </div>
    </main>
  );
}
