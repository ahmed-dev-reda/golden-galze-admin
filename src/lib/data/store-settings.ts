import "server-only";

import { requireAdmin } from "@/lib/auth/admin";
import { createClient } from "@/lib/supabase/server";
import {
  DEFAULT_STORE_SETTINGS,
  type StoreSettings,
} from "@/lib/store-settings";

export async function getAdminStoreSettings(): Promise<StoreSettings> {
  await requireAdmin();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("store_settings")
    .select(
      "facebook_url, tiktok_url, instagram_url, youtube_url, delivery_fee, delivery_areas",
    )
    .eq("id", true)
    .maybeSingle();

  if (error) throw error;
  if (!data) return DEFAULT_STORE_SETTINGS;

  return {
    facebook_url: data.facebook_url,
    tiktok_url: data.tiktok_url,
    instagram_url: data.instagram_url,
    youtube_url: data.youtube_url,
    delivery_fee: Number(data.delivery_fee),
    delivery_areas: data.delivery_areas,
  };
}
