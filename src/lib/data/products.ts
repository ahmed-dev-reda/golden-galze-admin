import "server-only";

import { requireAdmin } from "@/lib/auth/admin";
import { createClient } from "@/lib/supabase/server";
import { cairoBusinessDate } from "@/lib/business-date";
import { getOrderItemsForOrders } from "@/lib/data/orders";
import {
  deliveryDateOf,
  isCancelledStatus,
  statusOf,
} from "@/lib/order-format";

// Keep these authenticated reads uncached until public product RLS access is verified.
export async function getAdminProducts() {
  await requireAdmin();
  const supabase = await createClient();
  const { data, error } = await supabase.from("donuts").select("*");

  if (error) throw error;
  return data;
}

export async function getAdminProduct(id: string) {
  await requireAdmin();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("donuts")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) throw error;
  return data;
}

/** Products with today's sold quantities, so edits are never misleading. */
export async function getAdminProductsWithTodaySales() {
  await requireAdmin();
  const supabase = await createClient();
  const businessDate = cairoBusinessDate();

  const [productsResult, ordersResult] = await Promise.all([
    supabase.from("donuts").select("*").order("created_at", { ascending: false }),
    supabase.from("orders").select("*").limit(1000),
  ]);
  if (productsResult.error) throw productsResult.error;
  if (ordersResult.error) throw ordersResult.error;

  const todayOrderIds = (ordersResult.data ?? [])
    .filter(
      (order) =>
        deliveryDateOf(order as Record<string, unknown>) === businessDate &&
        !isCancelledStatus(statusOf(order as Record<string, unknown>)),
    )
    .map((order) => order.id)
    .filter((id): id is string => typeof id === "string");

  const itemsByOrder = await getOrderItemsForOrders(supabase, todayOrderIds);
  const soldByProduct = new Map<string, number>();
  for (const items of itemsByOrder.values()) {
    for (const item of items) {
      soldByProduct.set(
        item.productId,
        (soldByProduct.get(item.productId) ?? 0) + item.quantity,
      );
    }
  }

  return {
    businessDate,
    products: (productsResult.data ?? []).map((donut) => ({
      ...donut,
      soldToday: soldByProduct.get(donut.id) ?? 0,
    })),
  };
}
