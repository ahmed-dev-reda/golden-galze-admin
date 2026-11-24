import "server-only";

import { requireAdmin } from "@/lib/auth/admin";
import { createClient } from "@/lib/supabase/server";

export type OrderFilter = "all" | "today" | "preorder";

export type AdminOrderRow = {
  id: string;
  created_at: string;
  payment_method: string | null;
  payment_proof: boolean | null;
  total: number | string;
  order_type?: string | null;
  fulfillment_date?: string | null;
};

export async function getAdminOrders() {
  await requireAdmin();
  const supabase = await createClient();
  const { data, error } = await supabase.from("orders").select("*");

  if (error) throw error;
  return data;
}

export async function getAdminPaymentProofOrders(
  filter: OrderFilter = "all",
): Promise<AdminOrderRow[]> {
  await requireAdmin();
  const supabase = await createClient();
  const columns =
    "id, created_at, payment_method, payment_proof, total, order_type, fulfillment_date";

  let query = supabase
    .from("orders")
    .select(columns)
    .order("created_at", { ascending: false });

  if (filter === "today") query = query.eq("order_type", "today");
  if (filter === "preorder") query = query.eq("order_type", "preorder");

  const { data, error } = await query;
  if (!error) return (data ?? []) as AdminOrderRow[];

  // Fallback for databases where the new order columns are not added yet.
  const { data: fallback, error: fallbackError } = await supabase
    .from("orders")
    .select("id, created_at, payment_method, payment_proof, total")
    .order("created_at", { ascending: false });
  if (fallbackError) throw fallbackError;
  return (fallback ?? []) as AdminOrderRow[];
}

export async function getAdminOrder(id: string) {
  await requireAdmin();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("orders")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function getAdminOrderDetails(id: string) {
  const order = await getAdminOrder(id);
  if (!order) return null;

  const supabase = await createClient();
  const { data: items, error } = await supabase
    .from("order_items")
    .select("product_id, quantity, unit_price")
    .eq("order_id", id);
  if (error) {
    const retry = await supabase
      .from("order_items")
      .select("donut_id, quantity, unit_price")
      .eq("order_id", id);
    if (retry.error) throw retry.error;
    return { order, items: retry.data ?? [] };
  }

  return { order, items: items ?? [] };
}

export async function getAdminOrderProductNames(ids: string[]) {
  if (ids.length === 0) return new Map<string, string>();
  await requireAdmin();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("donuts")
    .select("id, name")
    .in("id", ids);
  if (error) throw error;
  return new Map(
    (data ?? []).map((donut: { id: string; name: string }) => [
      donut.id,
      donut.name,
    ]),
  );
}
