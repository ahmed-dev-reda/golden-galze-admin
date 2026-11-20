import "server-only";

import { requireAdmin } from "@/lib/auth/admin";
import { createClient } from "@/lib/supabase/server";

export async function getAdminOrders() {
  await requireAdmin();
  const supabase = await createClient();
  const { data, error } = await supabase.from("orders").select("*");

  if (error) throw error;
  return data;
}

export async function getAdminPaymentProofOrders() {
  await requireAdmin();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("orders")
    .select("id, created_at, payment_method, payment_proof, total")
    .order("created_at", { ascending: false });

  if (error) throw error;
  return data;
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
