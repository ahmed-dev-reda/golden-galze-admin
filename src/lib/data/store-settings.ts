import "server-only";

import { requireAdmin } from "@/lib/auth/admin";
import { createClient } from "@/lib/supabase/server";
import {
  DEFAULT_STORE_SETTINGS,
  type StoreSettings,
} from "@/lib/store-settings";

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * The store keeps the InstaPay number and the optional payment link together in
 * the existing `instapay_account` column (separated by a newline) so the admin
 * dashboard does not need a database migration.
 */
function splitInstapayAccount(value: string) {
  const [account = "", ...linkParts] = value.split(/\r?\n/);
  return {
    account: account.trim(),
    link: linkParts.join("\n").trim(),
  };
}

export async function getAdminStoreSettings(): Promise<StoreSettings> {
  await requireAdmin();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("store_settings")
    .select(
      "facebook_url, tiktok_url, instagram_url, youtube_url, store_phone, whatsapp_phone, alternate_contact_phone, cash_on_delivery_enabled, instapay_enabled, instapay_account, ordering_enabled, store_closed_message, delivery_fee, delivery_areas, delivery_fees, working_days, holidays",
    )
    .eq("id", true)
    .maybeSingle();

  if (error) throw error;
  if (!data) return DEFAULT_STORE_SETTINGS;

  if (!isStringArray(data.delivery_areas)) {
    throw new Error("Store delivery areas have an invalid format.");
  }
  const areas = data.delivery_areas;
  const storedFees = isRecord(data.delivery_fees) ? data.delivery_fees : {};
  const instapay = splitInstapayAccount(data.instapay_account);

  return {
    facebook_url: data.facebook_url,
    tiktok_url: data.tiktok_url,
    instagram_url: data.instagram_url,
    youtube_url: data.youtube_url,
    store_phone: data.store_phone,
    whatsapp_phone: data.whatsapp_phone,
    alternate_contact_phone: data.alternate_contact_phone,
    cash_on_delivery_enabled: data.cash_on_delivery_enabled,
    instapay_enabled: data.instapay_enabled,
    instapay_account: instapay.account,
    instapay_payment_link: instapay.link,
    ordering_enabled: data.ordering_enabled,
    store_closed_message: data.store_closed_message,
    delivery_fee: Number(data.delivery_fee),
    delivery_areas: areas,
    delivery_fees: Object.fromEntries(
      areas.map((area) => [
        area,
        Number(storedFees[area] ?? data.delivery_fee),
      ]),
    ),
    working_days: isStringArray(data.working_days)
      ? data.working_days
      : DEFAULT_STORE_SETTINGS.working_days,
    holidays: isStringArray(data.holidays)
      ? data.holidays
      : DEFAULT_STORE_SETTINGS.holidays,
  };
}
