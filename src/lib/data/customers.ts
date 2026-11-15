import "server-only";

import { requireAdmin } from "@/lib/auth/admin";
import { createClient } from "@/lib/supabase/server";

// Keep these authenticated reads uncached until public product RLS access is verified.
export async function getAdminCustomers() {
  await requireAdmin();
  const supabase = await createClient();
  const { data, error } = await supabase.from("customers").select("*");

  if (error) throw error;
  return data;
}

export async function getAdminCustomer(id: string) {
  await requireAdmin();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("customers")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) throw error;
  return data;
}
