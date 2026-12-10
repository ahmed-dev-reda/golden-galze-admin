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

function numericOrNull(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : null;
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

type StoreSettingsRow = {
  facebook_url: string;
  tiktok_url: string;
  instagram_url: string;
  youtube_url: string;
  store_phone: string;
  whatsapp_phone: string;
  alternate_contact_phone: string;
  cash_on_delivery_enabled: boolean;
  instapay_enabled: boolean;
  instapay_account: string;
  ordering_enabled: boolean;
  store_closed_message: string;
  delivery_fee: number | string;
  delivery_areas: unknown;
  delivery_fees: unknown;
  working_days: unknown;
  holidays: unknown;
  welcome_message?: string;
  welcome_paragraph?: string;
  store_note?: string | null;
  delivery_fee_waived?: boolean | null;
  delivery_fee_before_waiver?: number | string | null;
  delivery_fees_before_waiver?: unknown;
  free_delivery_threshold?: number | string | null;
};

function readWelcomeText(
  value: unknown,
  fallback: string,
): string {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

export async function getAdminStoreSettings(): Promise<StoreSettings> {
  await requireAdmin();
  const supabase = await createClient();

  // Selecting * keeps the dashboard working before optional columns (welcome
  // copy, delivery waiver, free-delivery threshold) are added by migrations.
  const { data: row, error } = await supabase
    .from("store_settings")
    .select("*")
    .eq("id", true)
    .maybeSingle();
  if (error) throw error;

  const data = row as unknown as StoreSettingsRow | null;
  if (!data) return DEFAULT_STORE_SETTINGS;

  if (!isStringArray(data.delivery_areas)) {
    throw new Error("Store delivery areas have an invalid format.");
  }
  const areas = data.delivery_areas;
  const storedFees = isRecord(data.delivery_fees) ? data.delivery_fees : {};
  const instapay = splitInstapayAccount(data.instapay_account);
  const waived = data.delivery_fee_waived === true;

  // While fees are waived, the live columns hold zeros for the storefront and
  // the configured prices stay in the `*_before_waiver` columns.
  const liveFee = numericOrNull(data.delivery_fee) ?? 0;
  const feeBeforeWaiver = numericOrNull(data.delivery_fee_before_waiver);
  const feesBeforeWaiver =
    waived && isRecord(data.delivery_fees_before_waiver)
      ? data.delivery_fees_before_waiver
      : null;
  const configuredFee = waived ? (feeBeforeWaiver ?? liveFee) : liveFee;
  const configuredFees = feesBeforeWaiver ?? storedFees;
  const threshold = numericOrNull(data.free_delivery_threshold);

  return {
    welcome_message: readWelcomeText(
      data.welcome_message,
      DEFAULT_STORE_SETTINGS.welcome_message,
    ),
    welcome_paragraph: readWelcomeText(
      data.welcome_paragraph,
      DEFAULT_STORE_SETTINGS.welcome_paragraph,
    ),
    store_note:
      typeof data.store_note === "string" ? data.store_note.trim() : "",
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
    delivery_fee: configuredFee,
    delivery_areas: areas,
    delivery_fees: Object.fromEntries(
      areas.map((area) => [area, numericOrNull(configuredFees[area]) ?? configuredFee]),
    ),
    delivery_fee_waived: waived,
    free_delivery_threshold: threshold !== null && threshold > 0 ? threshold : null,
    working_days: isStringArray(data.working_days)
      ? data.working_days
      : DEFAULT_STORE_SETTINGS.working_days,
    holidays: isStringArray(data.holidays)
      ? data.holidays
      : DEFAULT_STORE_SETTINGS.holidays,
  };
}
