import "server-only";

import { requireAdmin } from "@/lib/auth/admin";
import { createClient } from "@/lib/supabase/server";

// Keep these authenticated reads uncached until public product RLS access is verified.
export async function getAdminOrders() {
  await requireAdmin();
  const supabase = await createClient();
  const { data, error } = await supabase.from("orders").select("*");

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
