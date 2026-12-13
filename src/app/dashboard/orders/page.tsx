import { Suspense } from "react";
import { connection } from "next/server";

import OrdersTable from "@/components/tables/orders/orders-table";
import { TableSearch } from "@/components/dashboard/table-search";
import {
  getOrdersTableData,
  type OrderFilter,
  type OrdersQuery,
} from "@/lib/data/orders";

type SearchParams = {
  q?: string;
  filter?: string;
  status?: string;
  paymentMethod?: string;
  todayPage?: string;
  tomorrowPage?: string;
  thirdPage?: string;
  deliveredPage?: string;
  cancelledPage?: string;
  oldPage?: string;
};

type PagingKey =
  | "todayPage"
  | "tomorrowPage"
  | "thirdPage"
  | "deliveredPage"
  | "cancelledPage"
  | "oldPage";

function parseFilter(value: string | undefined): OrderFilter {
  return value === "today" ||
    value === "tomorrow" ||
    value === "third" ||
    value === "delivered" ||
    value === "cancelled" ||
    value === "old"
    ? value
    : "all";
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
    q: typeof params.q === "string" ? params.q : "",
    filter: parseFilter(params.filter),
    status: params.status ?? "",
    paymentMethod: params.paymentMethod ?? "",
  };
  const pages = {
    today: positiveInt(params.todayPage),
    tomorrow: positiveInt(params.tomorrowPage),
    third: positiveInt(params.thirdPage),
    delivered: positiveInt(params.deliveredPage),
    cancelled: positiveInt(params.cancelledPage),
    old: positiveInt(params.oldPage),
  };
  const data = await getOrdersTableData(query, pages);

  const totalPages = (total: number) =>
    Math.max(1, Math.ceil(total / data.pageSize));
  const pageHref = (key: PagingKey, page: number) =>
    buildOrdersUrl({ ...params, ...query, [key]: page });
  const paging = (key: PagingKey, total: number, page: number) => {
    const count = totalPages(total);
    return {
      page,
      totalPages: count,
      prevHref: page > 1 ? pageHref(key, page - 1) : null,
      nextHref: page < count ? pageHref(key, page + 1) : null,
    };
  };

  return (
    <main className="space-y-5" dir="rtl">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">الطلبات</h1>
          <p className="mt-1 text-xs text-muted-foreground">
            ابحث بالـ ID أو رقم الطلب.
          </p>
        </div>
        <Suspense
          fallback={
            <div className="h-9 w-full animate-pulse rounded-md bg-muted sm:max-w-md" />
          }
        >
          <TableSearch
            placeholder="ابحث برقم الطلب / ID"
            className="w-full sm:max-w-md"
          />
        </Suspense>
      </div>

      <OrdersTable
        title="طلبات النهاردة"
        rows={data.today}
        total={data.todayTotal}
        emptyMessage="مفيش طلبات النهاردة."
        {...paging("todayPage", data.todayTotal, pages.today)}
      />
      <OrdersTable
        title="حجوزات بكرة"
        rows={data.tomorrow}
        total={data.tomorrowTotal}
        emptyMessage="مفيش حجوزات بكرا."
        {...paging("tomorrowPage", data.tomorrowTotal, pages.tomorrow)}
      />
      <OrdersTable
        title="حجوزات بعد بكرة"
        rows={data.third}
        total={data.thirdTotal}
        emptyMessage="مفيش حجوزات بعد بكرة."
        {...paging("thirdPage", data.thirdTotal, pages.third)}
      />

      <OrdersTable
        title="الطلبات اللي اتسلمت"
        rows={data.delivered}
        total={data.deliveredTotal}
        emptyMessage="مفيش طلبات اتسلمت."
        {...paging("deliveredPage", data.deliveredTotal, pages.delivered)}
      />
      <OrdersTable
        title="الطلبات الملغاة"
        rows={data.cancelled}
        total={data.cancelledTotal}
        emptyMessage="مفيش طلبات ملغاة."
        {...paging("cancelledPage", data.cancelledTotal, pages.cancelled)}
      />
      {data.oldTotal > 0 && (
        <OrdersTable
          title="طلبات غير مصنفة"
          rows={data.old}
          total={data.oldTotal}
          emptyMessage="لا توجد طلبات قديمة أو غير مصنفة."
            {...paging("oldPage", data.oldTotal, pages.old)}
        />
      )}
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
