import "server-only";

import { requireAdmin } from "@/lib/auth/admin";
import { createClient } from "@/lib/supabase/server";
import { cairoBusinessDate } from "@/lib/business-date";
import {
  addressOf,
  alternatePhoneOf,
  amountOf,
  createdAtOf,
  customerIdOf,
  customerLocationUrlOf,
  customerNameOf,
  customerPhoneOf,
  deliveryDateOf,
  discountCodeOf,
  hasPaymentProof,
  isActiveStatus,
  isCancelledStatus,
  notesOf,
  numericOf,
  numericValue,
  booleanOf,
  orderDateGroup,
  orderNumberOf,
  paymentImageUrlOf,
  paymentMethodOf,
  paymentStatusOf,
  statusOf,
  type AdminOrderItem,
  type AdminOrderRow,
  type OrderDateGroup,
} from "@/lib/order-format";

export type { AdminOrderItem, AdminOrderRow } from "@/lib/order-format";

export type OrderFilter = "all" | OrderDateGroup;

export type OrdersQuery = {
  filter?: OrderFilter;
  q?: string;
  status?: string;
  paymentMethod?: string;
};

export type OrdersTableData = {
  today: AdminOrderRow[];
  tomorrow: AdminOrderRow[];
  third: AdminOrderRow[];
  delivered: AdminOrderRow[];
  cancelled: AdminOrderRow[];
  old: AdminOrderRow[];
  todayTotal: number;
  tomorrowTotal: number;
  thirdTotal: number;
  deliveredTotal: number;
  cancelledTotal: number;
  oldTotal: number;
  pageSize: number;
  businessDate: string;
  tomorrowDate: string;
  thirdDate: string;
};

type RawRow = Record<string, unknown>;
type SupabaseClient = Awaited<ReturnType<typeof createClient>>;

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const ORDERS_PAGE_SIZE = 10;

/** One bounded read instead of a query per order. */
async function fetchRawOrders(
  supabase: SupabaseClient,
  limit = 2000,
): Promise<RawRow[]> {
  const { data, error } = await supabase
    .from("orders")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data ?? []) as unknown as RawRow[];
}

/** Customer details are joined through orders.customer_id. */
async function fetchCustomers(
  supabase: SupabaseClient,
  ids: string[],
): Promise<Map<string, RawRow>> {
  if (ids.length === 0) return new Map();
  // Read the row as-is; do not assume which contact columns exist.
  const { data, error } = await supabase
    .from("customers")
    .select("*")
    .in("id", ids);
  if (error) throw error;

  return new Map(
    ((data ?? []) as unknown as RawRow[])
      .filter((row) => typeof row.id === "string")
      .map((row) => [row.id as string, row]),
  );
}

/**
 * order_items are linked to orders by order_id. The exact live columns are
 * requested so a schema mismatch fails loudly instead of being hidden.
 */
export async function getOrderItemsForOrders(
  supabase: SupabaseClient,
  orderIds: string[],
): Promise<Map<string, AdminOrderItem[]>> {
  const result = new Map<string, AdminOrderItem[]>();
  if (orderIds.length === 0) return result;

  // Read the full row and pick the real product reference column from it.
  const { data, error } = await supabase
    .from("order_items")
    .select("*")
    .in("order_id", orderIds);
  if (error) throw error;

  for (const raw of (data ?? []) as unknown as RawRow[]) {
    const orderId = typeof raw.order_id === "string" ? raw.order_id : "";
    const productId =
      typeof raw.product_id === "string"
        ? raw.product_id
        : typeof raw.donut_id === "string"
          ? raw.donut_id
          : "";
    if (!orderId) continue;
    const items = result.get(orderId) ?? [];
    items.push({
      productId,
      name: productId,
      quantity: numericValue(raw.quantity) ?? 0,
      unitPrice: numericValue(raw.unit_price) ?? 0,
    });
    result.set(orderId, items);
  }
  return result;
}

async function fetchProductNames(
  supabase: SupabaseClient,
  ids: string[],
): Promise<Map<string, string>> {
  if (ids.length === 0) return new Map();
  const { data, error } = await supabase
    .from("donuts")
    .select("id, name")
    .in("id", ids);
  if (error) throw error;

  return new Map(
    ((data ?? []) as unknown as RawRow[])
      .filter(
        (row) => typeof row.id === "string" && typeof row.name === "string",
      )
      .map((row) => [row.id as string, row.name as string]),
  );
}

/** Decorate several groups with only two extra queries in total. */
async function decorateMany(
  supabase: SupabaseClient,
  groups: RawRow[][],
  customers: Map<string, RawRow>,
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
        .map((item) => item.productId)
        .filter(Boolean),
    ),
  );
  const names = await fetchProductNames(supabase, productIds);

  return groups.map((rows) =>
    rows.map((row) => {
      const id = typeof row.id === "string" ? row.id : "";
      const customer = customers.get(customerIdOf(row)) ?? {};
      const date = deliveryDateOf(row);
      const items = (itemsById.get(id) ?? []).map((item) => ({
        ...item,
        name: names.get(item.productId) ?? "منتج محذوف",
      }));

      return {
        ...row,
        id,
        order_number: orderNumberOf(row) || id,
        created_at: createdAtOf(row),
        customer_id: customerIdOf(row),
        payment_method: paymentMethodOf(row),
        payment_proof: booleanOf(row, "payment_proof"),
        payment_status: paymentStatusOf(row),
        status: statusOf(row),
        dilivery_date:
          typeof row.dilivery_date === "string" ? row.dilivery_date : "",
        payment_image_url: paymentImageUrlOf(row),
        dilivery_fee: numericOf(row, "dilivery_fee"),
        subtotal: numericOf(row, "subtotal"),
        total: numericOf(row, "total"),
        discount_code: discountCodeOf(row),
        discount_amount: numericOf(row, "discount_amount"),
        notes: notesOf(row),
        orderNumber: orderNumberOf(row) || id,
        createdAt: createdAtOf(row),
        customerId: customerIdOf(row),
        customerName: customerNameOf(customer),
        customerPhone: customerPhoneOf(customer),
        alternatePhone: alternatePhoneOf(customer),
        address: addressOf(customer),
        customerLocationUrl: customerLocationUrlOf(row),
        deliveryDate: date,
        dateGroup: orderDateGroup(
          row,
          cairoBusinessDate(0),
          cairoBusinessDate(1),
          cairoBusinessDate(2),
        ),
        paymentMethod: paymentMethodOf(row),
        paymentStatus: paymentStatusOf(row),
        hasProof: hasPaymentProof(row),
        paymentImageUrl: paymentImageUrlOf(row),
        deliveryFee: amountOf(row, "dilivery_fee"),
        discountCode: discountCodeOf(row),
        discountAmount: numericOf(row, "discount_amount"),
        items,
      };
    }),
  );
}

async function decorate(
  supabase: SupabaseClient,
  rows: RawRow[],
  customers: Map<string, RawRow>,
): Promise<AdminOrderRow[]> {
  const [decorated] = await decorateMany(supabase, [rows], customers);
  return decorated ?? [];
}

function applyCommonFilters(
  rows: RawRow[],
  query: OrdersQuery,
  customers: Map<string, RawRow>,
  businessDate: string,
  tomorrowDate: string,
  thirdDate: string,
): RawRow[] {
  const q = query.q?.trim().toLowerCase() ?? "";
  const filter = query.filter ?? "all";
  const status = query.status?.trim() ?? "";
  const method = query.paymentMethod?.trim().toLowerCase() ?? "";

  return rows.filter((row) => {
    if (
      filter !== "all" &&
      orderDateGroup(row, businessDate, tomorrowDate, thirdDate) !== filter
    ) {
      return false;
    }
    if (status && statusOf(row) !== status) return false;
    if (method && paymentMethodOf(row) !== method) return false;
    if (!q) return true;

    const customer = customers.get(customerIdOf(row)) ?? {};
    return [
      typeof row.id === "string" ? row.id : "",
      customerNameOf(customer),
      customerPhoneOf(customer),
      notesOf(row),
    ]
      .join(" ")
      .toLowerCase()
      .includes(q);
  });
}

function paginate(rows: RawRow[], page: number, pageSize: number) {
  const safe = Number.isInteger(page) && page > 0 ? page : 1;
  return rows.slice((safe - 1) * pageSize, safe * pageSize);
}

/**
 * Orders page data. Every group comes from the live `dilivery_date` column and
 * the server's Cairo business date. Rows with no date go to "old".
 */
export async function getOrdersTableData(
  query: OrdersQuery,
  pages: {
    today?: number;
    tomorrow?: number;
    third?: number;
    delivered?: number;
    cancelled?: number;
    old?: number;
  } = {},
): Promise<OrdersTableData> {
  await requireAdmin();
  const supabase = await createClient();
  const businessDate = cairoBusinessDate(0);
  const tomorrowDate = cairoBusinessDate(1);
  const thirdDate = cairoBusinessDate(2);

  const all = await fetchRawOrders(supabase);
  const customers = await fetchCustomers(
    supabase,
    Array.from(new Set(all.map((row) => customerIdOf(row)).filter(Boolean))),
  );
  const filtered = applyCommonFilters(
    all,
    query,
    customers,
    businessDate,
    tomorrowDate,
    thirdDate,
  );

  const group = (row: RawRow) =>
    orderDateGroup(row, businessDate, tomorrowDate, thirdDate);
  const byCreatedDesc = (a: RawRow, b: RawRow) =>
    createdAtOf(b).localeCompare(createdAtOf(a));

  const todayRows = filtered.filter((row) => group(row) === "today");
  const tomorrowRows = filtered
    .filter((row) => group(row) === "tomorrow")
    .sort(byCreatedDesc);
  const thirdRows = filtered
    .filter((row) => group(row) === "third")
    .sort((a, b) => {
      const dateA = deliveryDateOf(a) ?? "";
      const dateB = deliveryDateOf(b) ?? "";
      return dateA === dateB ? byCreatedDesc(a, b) : dateA.localeCompare(dateB);
    });
  const deliveredRows = filtered
    .filter((row) => group(row) === "delivered")
    .sort((a, b) => {
      const dateA = deliveryDateOf(a) ?? "";
      const dateB = deliveryDateOf(b) ?? "";
      if (dateA !== dateB) return dateB.localeCompare(dateA);
      return byCreatedDesc(a, b);
    });
  const cancelledRows = filtered
    .filter((row) => group(row) === "cancelled")
    .sort(byCreatedDesc);
  const oldRows = filtered
    .filter((row) => group(row) === "old")
    .sort((a, b) => {
      const dateA = deliveryDateOf(a);
      const dateB = deliveryDateOf(b);
      if (dateA === null && dateB !== null) return 1;
      if (dateB === null && dateA !== null) return -1;
      if (dateA !== dateB) return (dateB ?? "").localeCompare(dateA ?? "");
      return byCreatedDesc(a, b);
    });

  const pageSize = ORDERS_PAGE_SIZE;
  const slices = [
    paginate(todayRows, pages.today ?? 1, pageSize),
    paginate(tomorrowRows, pages.tomorrow ?? 1, pageSize),
    paginate(thirdRows, pages.third ?? 1, pageSize),
    paginate(deliveredRows, pages.delivered ?? 1, pageSize),
    paginate(cancelledRows, pages.cancelled ?? 1, pageSize),
    paginate(oldRows, pages.old ?? 1, pageSize),
  ];
  const [today, tomorrow, third, delivered, cancelled, old] = await decorateMany(
    supabase,
    slices,
    customers,
  );

  return {
    today,
    tomorrow,
    third,
    delivered,
    cancelled,
    old,
    todayTotal: todayRows.length,
    tomorrowTotal: tomorrowRows.length,
    thirdTotal: thirdRows.length,
    deliveredTotal: deliveredRows.length,
    cancelledTotal: cancelledRows.length,
    oldTotal: oldRows.length,
    pageSize,
    businessDate,
    tomorrowDate,
    thirdDate,
  };
}

export type DashboardData = Awaited<ReturnType<typeof getAdminDashboardData>>;

/** Aggregates derived only from real Supabase columns. */
export async function getAdminDashboardData() {
  await requireAdmin();
  const supabase = await createClient();
  const businessDate = cairoBusinessDate(0);
  const tomorrowDate = cairoBusinessDate(1);
  const thirdDate = cairoBusinessDate(2);

  const [orders, productsResult, customersResult] = await Promise.all([
    fetchRawOrders(supabase, 1000),
    supabase
      .from("donuts")
      .select("id, name, today_stock, is_available")
      .limit(200),
    supabase.from("customers").select("id", { count: "exact", head: true }),
  ]);
  if (productsResult.error) throw productsResult.error;
  if (customersResult.error) throw customersResult.error;

  const group = (row: RawRow) =>
    orderDateGroup(row, businessDate, tomorrowDate, thirdDate);
  const todayRows = orders.filter((row) => group(row) === "today");
  const tomorrowRows = orders.filter((row) => group(row) === "tomorrow");

  const sumTotals = (rows: RawRow[]) =>
    rows.reduce((sum, row) => sum + amountOf(row, "total"), 0);

  // Cancelled orders stay visible, but their money is never counted as revenue.
  const billableOrders = orders.filter(
    (row) => !isCancelledStatus(statusOf(row)),
  );

  const todayItems = await getOrderItemsForOrders(
    supabase,
    todayRows
      .map((row) => (typeof row.id === "string" ? row.id : ""))
      .filter(Boolean),
  );
  const soldByProduct = new Map<string, number>();
  for (const items of todayItems.values()) {
    for (const item of items) {
      soldByProduct.set(
        item.productId,
        (soldByProduct.get(item.productId) ?? 0) + item.quantity,
      );
    }
  }

  const products = (productsResult.data ?? []).map((donut) => {
    const stock = numericValue(donut.today_stock);
    return {
      id: donut.id,
      name: donut.name,
      stock,
      soldToday: soldByProduct.get(donut.id) ?? 0,
      remaining: stock,
      isAvailable: donut.is_available,
    };
  });

  const customers = await fetchCustomers(
    supabase,
    Array.from(
      new Set(
        orders
          .slice(0, 5)
          .concat(tomorrowRows.slice(0, 5))
          .map((row) => customerIdOf(row))
          .filter(Boolean),
      ),
    ),
  );
  const [recentOrders, decoratedTomorrowOrders] = await Promise.all([
    decorate(supabase, orders.slice(0, 5), customers),
    decorate(supabase, tomorrowRows.slice(0, 5), customers),
  ]);

  return {
    businessDate,
    tomorrowDate,
    todaySales: sumTotals(todayRows),
    todayOrdersCount: todayRows.length,
    tomorrowOrdersCount: tomorrowRows.length,
    activeOrdersCount: orders.filter((row) => isActiveStatus(statusOf(row)))
      .length,
    completedOrdersCount: orders.filter((row) => statusOf(row) === "DELIVERED")
      .length,
    totalRevenue: sumTotals(billableOrders),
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

/** Backwards-compatible wrapper for the payment-proof filter. */
export async function getAdminPaymentProofOrders(filter: OrderFilter = "all") {
  await requireAdmin();
  const supabase = await createClient();
  const businessDate = cairoBusinessDate(0);
  const tomorrowDate = cairoBusinessDate(1);
  const thirdDate = cairoBusinessDate(2);
  const rows = await fetchRawOrders(supabase);
  const customers = await fetchCustomers(
    supabase,
    Array.from(new Set(rows.map((row) => customerIdOf(row)).filter(Boolean))),
  );
  return decorate(
    supabase,
    filter === "all"
      ? rows
      : rows.filter(
          (row) =>
            orderDateGroup(row, businessDate, tomorrowDate, thirdDate) ===
            filter,
        ),
    customers,
  );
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

  const order = data as unknown as RawRow;
  const [customers] = await Promise.all([
    fetchCustomers(supabase, [customerIdOf(order)].filter(Boolean)),
  ]);
  const [group] = await decorateMany(supabase, [[order]], customers);
  const row = group?.[0];
  if (!row) return null;
  return { order: row };
}

/**
 * Every order that belongs to one customer, newest first, with its items and
 * joined customer fields so the customer profile page can render it directly.
 */
export async function getAdminCustomerOrders(
  customerId: string,
): Promise<AdminOrderRow[]> {
  await requireAdmin();
  if (!UUID_PATTERN.test(customerId)) return [];

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("orders")
    .select("*")
    .eq("customer_id", customerId)
    .order("created_at", { ascending: false });
  if (error) throw error;

  const rows = (data ?? []) as unknown as RawRow[];
  if (rows.length === 0) return [];

  const customers = await fetchCustomers(supabase, [customerId]);
  return decorate(supabase, rows, customers);
}
