import "server-only";

import { requireAdmin } from "@/lib/auth/admin";
import {
  isMissingDiscountCodesTable,
  mapDiscountCodeRow,
  type DiscountCode,
  type DiscountCodeRow,
} from "@/lib/discount-codes";
import { createClient } from "@/lib/supabase/server";

export type AdminDiscountCodes = {
  codes: DiscountCode[];
  /** True until the discount_codes migration runs in the database. */
  missingTable: boolean;
};

export async function getAdminDiscountCodes(): Promise<AdminDiscountCodes> {
  await requireAdmin();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("discount_codes")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    if (isMissingDiscountCodesTable(error)) {
      return { codes: [], missingTable: true };
    }
    throw error;
  }

  const rows = (data ?? []) as unknown as DiscountCodeRow[];
  return {
    codes: rows.map(mapDiscountCodeRow),
    missingTable: false,
  };
}
