import "server-only";

import { requireAdmin } from "@/lib/auth/admin";
import { createClient } from "@/lib/supabase/server";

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
