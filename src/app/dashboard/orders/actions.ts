"use server";

import { requireAdmin } from "@/lib/auth/admin";
import { createClient } from "@/lib/supabase/server";

const ORDER_ID_PATTERN = /^[0-9a-f-]{36}$/i;
const PROOF_FILE_PATTERN = /^[0-9a-f-]{36}\.(png|jpg|webp)$/i;

export async function getAdminPaymentProof(orderId: string): Promise<string | null> {
  await requireAdmin();
  if (!ORDER_ID_PATTERN.test(orderId)) return null;

  const supabase = await createClient();
  const { data: order, error: orderError } = await supabase
    .from("orders")
    .select("payment_proof")
    .eq("id", orderId)
    .maybeSingle();
  if (orderError) {
    console.error("Unable to verify admin payment proof access.", orderError);
    throw new Error("تعذر تحميل إثبات التحويل.");
  }
  if (!order?.payment_proof) return null;

  const { data: files, error: listError } = await supabase.storage
    .from("payment_proof")
    .list(orderId, { limit: 10 });
  if (listError) {
    console.error("Unable to list admin payment proof files.", listError);
    throw new Error("تعذر تحميل إثبات التحويل.");
  }
  const file = files?.find(({ name }) => PROOF_FILE_PATTERN.test(name));
  if (!file) return null;

  const { data: image, error: downloadError } = await supabase.storage
    .from("payment_proof")
    .download(`${orderId}/${file.name}`);
  if (downloadError || !image) {
    console.error("Unable to download admin payment proof.", downloadError);
    throw new Error("تعذر تحميل إثبات التحويل.");
  }

  const type = ["image/png", "image/jpeg", "image/webp"].includes(image.type)
    ? image.type
    : file.name.endsWith(".png")
      ? "image/png"
      : file.name.endsWith(".webp")
        ? "image/webp"
        : "image/jpeg";
  const bytes = new Uint8Array(await image.arrayBuffer());
  return `data:${type};base64,${Buffer.from(bytes).toString("base64")}`;
}
