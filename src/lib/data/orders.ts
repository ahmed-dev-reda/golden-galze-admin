import "server-only";

import { requireAdmin } from "@/lib/auth/admin";
import { createClient } from "@/lib/supabase/server";
import { cairoBusinessDate } from "@/lib/business-date";
import {
  addressOf,
  createdAtOf,
  customerNameOf,
  customerPhoneOf,
  fulfillmentDateOf,
  hasPaymentProof,
  isActiveStatus,
  isLegacyOrder,
  isTodayOrder,
  isTomorrowOrder,
  notesOf,
  numericValue,
  orderDateGroup,
  orderTypeOf,
  paymentMethodOf,
  paymentStatusOf,
  statusOf,
  totalOf,
  type AdminOrderItem,
  type AdminOrderRow,
} from "@/lib/order-format";

export type { AdminOrderItem, AdminOrderRow } from "@/lib/order-format";

export type OrderFilter = "all" | "today" | "preorder";

export type OrdersQuery = {
  filter?: OrderFilter;
  q?: string;
  status?: string;
  paymentMethod?: string;
};

export type OrdersTableData = {
  today: AdminOrderRow[];
  tomorrow: AdminOrderRow[];
  later: AdminOrderRow[];
  old: AdminOrderRow[];
  todayTotal: number;
  tomorrowTotal: number;
  laterTotal: number;
  oldTotal: number;
  pageSize: number;
  businessDate: string;
  tomorrowDate: string;
};

type RawRow = Record<string, unknown>;

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const ORDERS_PAGE_SIZE = 10;

/**
 * One bounded read instead of a query per order. The orders table is only
 * readable through RLS by the configured admin, so we do not use a role key.
 */
async function fetchRawOrders(
  supabase: Awaited<ReturnType<typeof createClient>>,
  limit = 2000,
): Promise<RawRow[]> {
  const { data, error } = await supabase
    .from("orders")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) throw error;
  return (data ?? []) as RawRow[];
}

function applyCommonFilters(rows: RawRow[], query: OrdersQuery): RawRow[] {
  const q = query.q?.trim().toLowerCase() ?? "";
  const filter = query.filter ?? "all";
  const status = query.status?.trim().toUpperCase() ?? "";
  const method = query.paymentMethod?.trim().toLowerCase() ?? "";

  return rows.filter((row) => {
    if (filter !== "all" && orderTypeOf(row) !== filter) return false;
    if (status && statusOf(row) !== status) return false;
    if (method && paymentMethodOf(row) !== method) return false;
    if (!q) return true;

    const haystack = [
      String(row.id ?? ""),
      customerNameOf(row),
      customerPhoneOf(row),
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(q);
  });
}

function paginate(rows: RawRow[], page: number, pageSize: number) {
  const safePage = Number.isInteger(page) && page > 0 ? page : 1;
  return rows.slice((safePage - 1) * pageSize, safePage * pageSize);
}

/** Read order items for the given orders in a single query. */
export async function getOrderItemsForOrders(
  supabase: Awaited<ReturnType<typeof createClient>>,
  orderIds: string[],
): Promise<Map<string, AdminOrderItem[]>> {
  const result = new Map<string, AdminOrderItem[]>();
  if (orderIds.length === 0) return result;

  // Older databases used donut_id instead of product_id.
  const variants = [
    "order_id, product_id, donut_id, quantity, unit_price",
    "order_id, product_id, quantity, unit_price",
    "order_id, donut_id, quantity, unit_price",
  ];

  let rows: RawRow[] = [];
  for (const columns of variants) {
    const { data, error } = await supabase
      .from("order_items")
      .select(columns)
      .in("order_id", orderIds);
    if (!error) {
      rows = (data ?? []) as unknown as RawRow[];
      break;
    }
  }

  for (const row of rows) {
    const orderId = typeof row.order_id === "string" ? row.order_id : "";
    if (!orderId) continue;
    const productId =
      typeof row.product_id === "string"
        ? row.product_id
        : typeof row.donut_id === "string"
          ? row.donut_id
          : "";
    const quantity = numericValue(row.quantity) ?? 0;
    const unitPrice = numericValue(row.unit_price) ?? 0;
    const items = result.get(orderId) ?? [];
    items.push({ name: productId, quantity, unitPrice });
    result.set(orderId, items);
  }

  return result;
}

async function fetchProductNames(
  supabase: Awaited<ReturnType<typeof createClient>>,
  ids: string[],
): Promise<Map<string, string>> {
  if (ids.length === 0) return new Map();
  const { data, error } = await supabase
    .from("donuts")
    .select("id, name")
    .in("id", ids);
  if (error) throw error;

  return new Map(
    (data ?? [])
      .filter(
        (donut): donut is { id: string; name: string } =>
          typeof donut.id === "string" && typeof donut.name === "string",
      )
      .map((donut) => [donut.id, donut.name]),
  );
}

/** Decorate several groups of rows with only two extra queries total. */
async function decorateMany(
  supabase: Awaited<ReturnType<typeof createClient>>,
  groups: RawRow[][],
): Promise<AdminOrderRow[][]> {
  const ids = Array.from(
    new Set(
      groups
        .flat()
        .map((row) => (typeof row.id === "string" ? row.id : ""))
        .filter(Boolean),
    ),
  );
  const itemsById = await getOrderItemsForOrders(supabase, ids);
  const productIds = Array.from(
    new Set(
      Array.from(itemsById.values())
        .flat()
        .map((item) => item.name)
        .filter(Boolean),
    ),
  );
  const names = await fetchProductNames(supabase, productIds);

  return groups.map((rows) =>
    rows.map((row) => {
      const id = typeof row.id === "string" ? row.id : "";
      const items = (itemsById.get(id) ?? []).map((item) => ({
        ...item,
        name: names.get(item.name) ?? "منتج محذوف",
      }));
      return {
        id,
        createdAt: createdAtOf(row),
        fulfillmentDate: fulfillmentDateOf(row),
        orderType: orderTypeOf(row),
        isLegacy: isLegacyOrder(row),
        status: statusOf(row),
        paymentMethod: paymentMethodOf(row),
        paymentStatus: paymentStatusOf(row),
        hasProof: hasPaymentProof(row),
        customerName: customerNameOf(row),
        customerPhone: customerPhoneOf(row),
        address: addressOf(row),
        notes: notesOf(row),
        total: totalOf(row),
        items,
      };
    }),
  );
}

async function decorate(
  supabase: Awaited<ReturnType<typeof createClient>>,
  rows: RawRow[],
): Promise<AdminOrderRow[]> {
  const [decorated] = await decorateMany(supabase, [rows]);
  return decorated ?? [];
}

/**
 * Orders page data. Today's deliveries are identified by the Cairo business
 * date on the server — never by the visitor's clock. Rows with no
 * fulfillment_date are kept in their own clearly labelled group.
 */
export async function getOrdersTableData(
  query: OrdersQuery,
  pages: {
    today?: number;
    tomorrow?: number;
    later?: number;
    old?: number;
  } = {},
): Promise<OrdersTableData> {
  await requireAdmin();
  const supabase = await createClient();
  const businessDate = cairoBusinessDate();
  const tomorrowDate = cairoBusinessDate(1);
  const all = applyCommonFilters(await fetchRawOrders(supabase), query);

  const byCreatedDesc = (a: RawRow, b: RawRow) =>
    createdAtOf(b).localeCompare(createdAtOf(a));

  // Every row lands in exactly one group, based only on the real
  // fulfillment_date column from Supabase and the server's Cairo dates.
  const group = (row: RawRow) =>
    orderDateGroup(row, businessDate, tomorrowDate);
  const todayRows = all.filter((row) => group(row) === "today");
  const tomorrowRows = all
    .filter((row) => group(row) === "tomorrow")
    .sort(byCreatedDesc);
  const laterRows = all
    .filter((row) => group(row) === "later")
    .sort((a, b) => {
      const dateA = fulfillmentDateOf(a) ?? "";
      const dateB = fulfillmentDateOf(b) ?? "";
      return dateA === dateB ? byCreatedDesc(a, b) : dateA.localeCompare(dateB);
    });
  const oldRows = all
    .filter((row) => group(row) === "old")
    .sort((a, b) => {
      const dateA = fulfillmentDateOf(a);
      const dateB = fulfillmentDateOf(b);
      if (dateA === null && dateB !== null) return 1;
      if (dateB === null && dateA !== null) return -1;
      if (dateA !== dateB) return (dateB ?? "").localeCompare(dateA ?? "");
      return byCreatedDesc(a, b);
    });

  const pageSize = ORDERS_PAGE_SIZE;
  const pageSlices = [
    paginate(todayRows, pages.today ?? 1, pageSize),
    paginate(tomorrowRows, pages.tomorrow ?? 1, pageSize),
    paginate(laterRows, pages.later ?? 1, pageSize),
    paginate(oldRows, pages.old ?? 1, pageSize),
  ];
  const [today, tomorrow, later, old] = await decorateMany(
    supabase,
    pageSlices,
  );

  return {
    today,
    tomorrow,
    later,
    old,
    todayTotal: todayRows.length,
    tomorrowTotal: tomorrowRows.length,
    laterTotal: laterRows.length,
    oldTotal: oldRows.length,
    pageSize,
    businessDate,
    tomorrowDate,
  };
}

export type DashboardData = Awaited<ReturnType<typeof getAdminDashboardData>>;

/** Aggregates for the overview page, all derived from live Supabase rows. */
export async function getAdminDashboardData() {
  await requireAdmin();
  const supabase = await createClient();
  const businessDate = cairoBusinessDate();
  const tomorrowDate = cairoBusinessDate(1);

  const [orders, productsResult, customersResult] = await Promise.all([
    fetchRawOrders(supabase, 1000),
    supabase
      .from("donuts")
      .select("id, name, today_stock, is_available")
      .limit(200),
    supabase
      .from("customers")
      .select("id", { count: "exact", head: true }),
  ]);

  if (productsResult.error) throw productsResult.error;
  if (customersResult.error) throw customersResult.error;

  const todayOrders = orders.filter((row) =>
    isTodayOrder(row, businessDate),
  );
  const tomorrowOrders = orders.filter((row) =>
    isTomorrowOrder(row, tomorrowDate),
  );
  const activeOrders = orders.filter((row) =>
    isActiveStatus(statusOf(row)),
  );
  const completedOrders = orders.filter(
    (row) => statusOf(row) === "DELIVERED",
  );

  // Preorders are never counted as today's sales. InstaPay orders are only
  // counted as registered revenue once a proof of transfer exists.
  const isPaid = (row: RawRow) =>
    paymentMethodOf(row) !== "instapay" || hasPaymentProof(row);
  const todaySales = todayOrders
    .filter((row) => statusOf(row) !== "CANCELLED" && isPaid(row))
    .reduce((sum, row) => sum + totalOf(row), 0);
  const totalRevenue = orders
    .filter(
      (row) =>
        statusOf(row) !== "CANCELLED" &&
        orderTypeOf(row) !== "preorder" &&
        !isTomorrowOrder(row, tomorrowDate) &&
        isPaid(row),
    )
    .reduce((sum, row) => sum + totalOf(row), 0);

  const todayItems = await getOrderItemsForOrders(
    supabase,
    todayOrders
      .map((row) => (typeof row.id === "string" ? row.id : ""))
      .filter(Boolean),
  );
  const soldByProduct = new Map<string, number>();
  for (const items of todayItems.values()) {
    for (const item of items) {
      soldByProduct.set(
        item.name,
        (soldByProduct.get(item.name) ?? 0) + item.quantity,
      );
    }
  }

  const products = (productsResult.data ?? []).map((donut) => {
    const stock = numericValue(donut.today_stock);
    const soldToday = soldByProduct.get(donut.id) ?? 0;
    return {
      id: donut.id,
      name: donut.name,
      stock,
      soldToday,
      // today_stock is the live figure after the order RPC deducted sales.
      remaining: stock,
      isAvailable: donut.is_available,
    };
  });

  const [recentOrders, decoratedTomorrowOrders] = await decorateMany(
    supabase,
    [orders.slice(0, 5), tomorrowOrders.slice(0, 5)],
  );

  return {
    businessDate,
    tomorrowDate,
    todaySales,
    todayOrdersCount: todayOrders.length,
    tomorrowOrdersCount: tomorrowOrders.length,
    activeOrdersCount: activeOrders.length,
    completedOrdersCount: completedOrders.length,
    totalRevenue,
    customerCount: customersResult.count ?? 0,
    outOfStockCount: products.filter((product) => product.remaining === 0)
      .length,
    unsetStockCount: products.filter((product) => product.remaining === null)
      .length,
    products,
    recentOrders,
    tomorrowOrders: decoratedTomorrowOrders,
  };
}

/** Backwards-compatible read used by the customers table. */
export async function getAdminOrders() {
  await requireAdmin();
  const supabase = await createClient();
  const { data, error } = await supabase.from("orders").select("*");
  if (error) throw error;
  return (data ?? []) as unknown as RawRow[];
}

/** Backwards-compatible read used by earlier versions of the orders page. */
export async function getAdminPaymentProofOrders(filter: OrderFilter = "all") {
  await requireAdmin();
  const supabase = await createClient();
  const businessDate = cairoBusinessDate();
  const rows = await fetchRawOrders(supabase);
  const filtered =
    filter === "today"
      ? rows.filter((row) => isTodayOrder(row, businessDate))
      : filter === "preorder"
        ? rows.filter((row) => orderTypeOf(row) === "preorder")
        : rows;
  return decorate(supabase, filtered);
}

export async function getAdminOrderDetails(id: string) {
  await requireAdmin();
  if (!UUID_PATTERN.test(id)) return null;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("orders")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;

  const order = data as RawRow;
  const items = await getOrderItemsForOrders(supabase, [id]);
  const names = await fetchProductNames(
    supabase,
    (items.get(id) ?? []).map((item) => item.name),
  );

  return {
    order: {
      id,
      createdAt: createdAtOf(order),
      fulfillmentDate: fulfillmentDateOf(order),
      orderType: orderTypeOf(order),
      isLegacy: isLegacyOrder(order),
      status: statusOf(order),
      paymentMethod: paymentMethodOf(order),
      paymentStatus: paymentStatusOf(order),
      hasProof: hasPaymentProof(order),
      customerName: customerNameOf(order),
      customerPhone: customerPhoneOf(order),
      address: addressOf(order),
      notes: notesOf(order),
      total: totalOf(order),
      items: (items.get(id) ?? []).map((item) => ({
        ...item,
        name: names.get(item.name) ?? "منتج محذوف",
      })),
    } satisfies AdminOrderRow,
  };
}
