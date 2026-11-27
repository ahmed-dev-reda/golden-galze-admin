import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { Filter, Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import OrdersTable from "@/components/tables/orders/orders-table";
import {
  getOrdersTableData,
  type OrderFilter,
  type OrdersQuery,
} from "@/lib/data/orders";
import {
  ORDER_STATUS_LABELS,
  ORDER_STATUSES,
  PAYMENT_METHOD_LABELS,
} from "@/lib/order-format";

type SearchParams = {
  q?: string;
  filter?: string;
  status?: string;
  paymentMethod?: string;
  todayPage?: string;
  tomorrowPage?: string;
  laterPage?: string;
  oldPage?: string;
};

function parseFilter(value: string | undefined): OrderFilter {
  return value === "today" || value === "preorder" ? value : "all";
}

function positiveInt(value: string | undefined) {
  const parsed = Number.parseInt(value ?? "1", 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : 1;
}

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  return (
    <Suspense fallback={<OrdersPageSkeleton />}>
      <AdminOrdersPage params={params} />
    </Suspense>
  );
}

async function AdminOrdersPage({ params }: { params: SearchParams }) {
  await connection();

  const query: OrdersQuery = {
    q: params.q ?? "",
    filter: parseFilter(params.filter),
    status: params.status ?? "",
    paymentMethod: params.paymentMethod ?? "",
  };
  const pages = {
    today: positiveInt(params.todayPage),
    tomorrow: positiveInt(params.tomorrowPage),
    later: positiveInt(params.laterPage),
    old: positiveInt(params.oldPage),
  };
  const data = await getOrdersTableData(query, pages);

  function pageHref(
    key: "todayPage" | "tomorrowPage" | "laterPage" | "oldPage",
    page: number,
  ) {
    return buildOrdersUrl({ ...params, ...query, [key]: page });
  }

  const totalPages = (total: number) => Math.max(1, Math.ceil(total / data.pageSize));

  return (
    <main className="space-y-5" dir="rtl">
      <div>
        <h1 className="text-2xl font-bold">الطلبات</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          طلبات التوصيل اليوم والحجوزات القادمة — تاريخ العمل{" "}
          <span dir="ltr">{data.businessDate}</span> (القاهرة)
        </p>
      </div>

      <form
        method="get"
        className="grid grid-cols-1 gap-3 rounded-xl border bg-card p-4 sm:grid-cols-2 lg:grid-cols-5"
      >
        <div className="flex items-center gap-2 sm:col-span-2">
          <Search className="size-4 shrink-0 text-muted-foreground" />
          <Input
            name="q"
            defaultValue={query.q}
            placeholder="رقم الطلب أو اسم العميل أو الهاتف"
            className="text-right"
          />
        </div>
        <select
          name="filter"
          aria-label="نوع الطلب"
          defaultValue={query.filter}
          className="h-9 rounded-md border border-input bg-background px-3 text-sm"
        >
          <option value="all">كل الأنواع</option>
          <option value="today">دوناتس النهاردة</option>
          <option value="preorder">الحجوزات القادمة</option>
        </select>
        <select
          name="status"
          aria-label="حالة الطلب"
          defaultValue={query.status}
          className="h-9 rounded-md border border-input bg-background px-3 text-sm"
        >
          <option value="">كل الحالات</option>
          {ORDER_STATUSES.map((status) => (
            <option key={status} value={status}>
              {ORDER_STATUS_LABELS[status]}
            </option>
          ))}
        </select>
        <select
          name="paymentMethod"
          aria-label="طريقة الدفع"
          defaultValue={query.paymentMethod}
          className="h-9 rounded-md border border-input bg-background px-3 text-sm"
        >
          <option value="">كل الطرق</option>
          {Object.entries(PAYMENT_METHOD_LABELS).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
        <div className="flex gap-2 sm:col-span-2 lg:col-span-5">
          <Button type="submit" className="flex-1">
            <Filter className="ml-2 size-4" />
            تطبيق الفلترة
          </Button>
          <Button type="button" variant="outline" asChild className="flex-1">
            <Link href="/dashboard/orders">إعادة التعيين</Link>
          </Button>
        </div>
      </form>

      <OrdersTable
        title="طلبات تسليم النهاردة"
        description="مرتبة من الأحدث إلى الأقدم. الطلبات بدون تاريخ تجهيز لا تظهر هنا."
        rows={data.today}
        total={data.todayTotal}
        page={pages.today}
        totalPages={totalPages(data.todayTotal)}
        prevHref={pages.today > 1 ? pageHref("todayPage", pages.today - 1) : null}
        nextHref={
          pages.today < totalPages(data.todayTotal)
            ? pageHref("todayPage", pages.today + 1)
            : null
        }
        emptyMessage="لا توجد طلبات تسليم اليوم."
      />

      <OrdersTable
        title="حجوزات الغد"
        description={`تاريخ التجهيز ${data.tomorrowDate} — مرتبة من الأحدث إلى الأقدم.`}
        rows={data.tomorrow}
        total={data.tomorrowTotal}
        page={pages.tomorrow}
        totalPages={totalPages(data.tomorrowTotal)}
        prevHref={
          pages.tomorrow > 1 ? pageHref("tomorrowPage", pages.tomorrow - 1) : null
        }
        nextHref={
          pages.tomorrow < totalPages(data.tomorrowTotal)
            ? pageHref("tomorrowPage", pages.tomorrow + 1)
            : null
        }
        emptyMessage="لا توجد حجوزات للغد."
      />

      <OrdersTable
        title="طلبات في مواعيد لاحقة"
        description="تاريخ تجهيز بعد الغد — مرتبة حسب التاريخ تصاعديًا، ثم الأحدث داخل كل تاريخ."
        rows={data.later}
        total={data.laterTotal}
        page={pages.later}
        totalPages={totalPages(data.laterTotal)}
        prevHref={
          pages.later > 1 ? pageHref("laterPage", pages.later - 1) : null
        }
        nextHref={
          pages.later < totalPages(data.laterTotal)
            ? pageHref("laterPage", pages.later + 1)
            : null
        }
        emptyMessage="لا توجد طلبات في مواعيد لاحقة."
      />

      <OrdersTable
        title="طلبات قديمة / غير مصنفة"
        description="طلبات بدون تاريخ تجهيز أو بتواريخ سابقة — معروضة حتى لا تختفي من لوحة التحكم."
        rows={data.old}
        total={data.oldTotal}
        page={pages.old}
        totalPages={totalPages(data.oldTotal)}
        prevHref={pages.old > 1 ? pageHref("oldPage", pages.old - 1) : null}
        nextHref={
          pages.old < totalPages(data.oldTotal)
            ? pageHref("oldPage", pages.old + 1)
            : null
        }
        emptyMessage="لا توجد طلبات قديمة أو غير مصنفة."
      />
    </main>
  );
}

function buildOrdersUrl(params: Record<string, string | number | undefined>) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && String(value) !== "") {
      search.set(key, String(value));
    }
  }
  const query = search.toString();
  return query ? `/dashboard/orders?${query}` : "/dashboard/orders";
}

function OrdersPageSkeleton() {
  return (
    <main className="space-y-5" dir="rtl">
      <div className="space-y-2">
        <div className="h-8 w-40 animate-pulse rounded bg-muted" />
        <div className="h-4 w-72 animate-pulse rounded bg-muted" />
      </div>
      {[0, 1, 2, 3].map((section) => (
        <div key={section} className="space-y-3 rounded-xl border p-4">
          <div className="h-6 w-48 animate-pulse rounded bg-muted" />
          <div className="h-40 animate-pulse rounded bg-muted" />
        </div>
      ))}
    </main>
  );
}
