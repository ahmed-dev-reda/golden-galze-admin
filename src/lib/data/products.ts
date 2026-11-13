import "server-only";

import { requireAdmin } from "@/lib/auth/admin";
import { createClient } from "@/lib/supabase/server";

const productListFields =
  "id, name, description, price, image_url, is_available, created_at, quantity";
const productEditFields =
  "id, name, description, price, quantity, image_url, is_available";

// Keep these authenticated reads uncached until public product RLS access is verified.
export async function getAdminProducts() {
  await requireAdmin();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("donuts")
    .select(productListFields);

  if (error) throw error;
  return data;
}

export async function getAdminProduct(id: string) {
  await requireAdmin();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("donuts")
    .select(productEditFields)
    .eq("id", id)
    .maybeSingle();

  if (error) throw error;
  return data;
}
