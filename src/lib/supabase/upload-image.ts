import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

export async function uploadDonutImage(
  file: File,
  supabase: SupabaseClient,
) {
  const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

  if (!allowedTypes.includes(file.type)) {
    throw new Error("الصورة يجب أن تكون JPG أو PNG أو WebP");
  }

  if (file.size > 5 * 1024 * 1024) {
    throw new Error("حجم الصورة يجب ألا يتجاوز 5MB");
  }

  const extensions: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
  };

  const fileName = `${crypto.randomUUID()}.${extensions[file.type]}`;

  const { error } = await supabase.storage
    .from("donuts")
    .upload(fileName, file, {
      cacheControl: "3600",
      upsert: false,
      contentType: file.type,
    });

  if (error) throw error;

  const { data } = supabase.storage.from("donuts").getPublicUrl(fileName);

  return data.publicUrl;
}
