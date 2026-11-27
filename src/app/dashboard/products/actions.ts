"use server";

import { revalidatePath, updateTag } from "next/cache";
import { requireAdmin } from "@/lib/auth/admin";
import { createClient } from "@/lib/supabase/server";
import { uploadDonutImage } from "@/lib/supabase/upload-image";
import { isDonutCategory } from "@/lib/donut-categories";
import type { Donut } from "@/components/tables/products/products-table";

type ProductActionResult = { error?: string };
type CreateProductActionResult = { error: string } | { product: Donut };
type UpdateProductActionResult = { error: string } | { product: Donut };

const invalidProductMessage = "يرجى التحقق من بيانات المنتج.";
const saveProductErrorMessage = "تعذر حفظ المنتج، يرجى المحاولة مرة أخرى.";

function getString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : null;
}

function parsePrice(value: string | null): number | null {
  if (!value || !/^\d{1,8}(?:\.\d{1,2})?$/.test(value)) return null;
  const price = Number(value);
  return Number.isFinite(price) && price > 0 ? price : null;
}

/**
 * `quantity` was a legacy column and does not exist in the live donuts table.
 * Today's quantity lives in `today_stock`; an empty field means "not set".
 */
function getProductValues(formData: FormData) {
  const name = getString(formData, "name")?.trim();
  const price = parsePrice(getString(formData, "price"));
  const availabilityValue = getString(formData, "is_available");
  const category = getString(formData, "category");
  const stockValue = getString(formData, "today_stock");

  let todayStock: number | null = null;
  if (stockValue && stockValue.trim() !== "") {
    const parsed = Number(stockValue);
    if (
      !Number.isFinite(parsed) ||
      parsed < 0 ||
      parsed > 100000 ||
      !/^\d{1,6}(?:\.\d{1,2})?$/.test(stockValue.trim())
    ) {
      return null;
    }
    todayStock = Math.round(parsed * 100) / 100;
  }

  if (
    !name ||
    name.length > 100 ||
    price === null ||
    !category ||
    !isDonutCategory(category) ||
    (availabilityValue !== "true" && availabilityValue !== "false")
  ) {
    return null;
  }

  return {
    name,
    price,
    category,
    is_available: availabilityValue === "true",
    today_stock: todayStock,
  };
}

function getImage(formData: FormData): File | null | undefined {
  const value = formData.get("image");
  if (value === null || (value instanceof File && value.size === 0)) {
    return null;
  }

  if (!(value instanceof File)) return undefined;
  return value;
}

function isValidImage(file: File | null | undefined) {
  return (
    file !== undefined &&
    (file === null ||
      (file.size <= 5 * 1024 * 1024 &&
        ["image/jpeg", "image/png", "image/webp"].includes(file.type)))
  );
}

export async function createDonut(
  formData: FormData,
): Promise<CreateProductActionResult> {
  await requireAdmin();

  const product = getProductValues(formData);
  const image = getImage(formData);
  if (!product || !isValidImage(image)) {
    return { error: invalidProductMessage };
  }

  const supabase = await createClient();
  let imageUrl: string | null = null;
  let createdProduct: Donut;

  try {
    if (image) imageUrl = await uploadDonutImage(image, supabase);

    const { data, error } = await supabase
      .from("donuts")
      .insert({
        ...product,
        image_url: imageUrl,
      })
      .select("*")
      .single();

    if (error) {
      console.error("Unable to create donut.", error);
      return { error: saveProductErrorMessage };
    }
    if (!data) {
      console.error("Unable to create donut: no product was returned.");
      return { error: saveProductErrorMessage };
    }
    createdProduct = data;
  } catch (error) {
    console.error("Unable to create donut.", error);
    return { error: saveProductErrorMessage };
  }

  updateTag("products");
  revalidatePath("/dashboard/products");
  return { product: createdProduct };
}

export async function updateDonut(
  formData: FormData,
): Promise<UpdateProductActionResult> {
  await requireAdmin();

  const id = getString(formData, "id");
  const removeImageValue = getString(formData, "remove_image");
  const product = getProductValues(formData);
  const image = getImage(formData);

  if (
    !id ||
    id.length > 128 ||
    (removeImageValue !== "true" && removeImageValue !== "false") ||
    !product ||
    !isValidImage(image)
  ) {
    return { error: invalidProductMessage };
  }

  const supabase = await createClient();
  let updatedProduct: Donut;

  try {
    const { data: existingProduct, error: lookupError } = await supabase
      .from("donuts")
      .select("image_url")
      .eq("id", id)
      .maybeSingle();

    if (lookupError) {
      console.error("Unable to find donut for update.", lookupError);
      return { error: saveProductErrorMessage };
    }

    if (!existingProduct) {
      return { error: "المنتج المطلوب غير موجود." };
    }

    let imageUrl =
      removeImageValue === "true" ? null : existingProduct.image_url;
    if (image) imageUrl = await uploadDonutImage(image, supabase);

    const { data, error } = await supabase
      .from("donuts")
      .update({
        ...product,
        image_url: imageUrl,
      })
      .eq("id", id)
      .select("*")
      .maybeSingle();

    if (error) {
      console.error("Unable to update donut.", error);
      return { error: saveProductErrorMessage };
    }
    if (!data) {
      return { error: "المنتج المطلوب غير موجود أو غير متاح للتعديل." };
    }
    updatedProduct = data;
  } catch (error) {
    console.error("Unable to update donut.", error);
    return { error: saveProductErrorMessage };
  }

  updateTag("products");
  revalidatePath("/dashboard/products");
  return { product: updatedProduct };
}

/**
 * today_stock is a numeric column, so fractional values are valid and zero is
 * allowed. There is no stock_date column in the live database; the effective
 * date is the server's Cairo business date and is deliberately not written.
 */
function parseTodayStock(quantity: number): number | null {
  if (
    typeof quantity !== "number" ||
    !Number.isFinite(quantity) ||
    quantity < 0 ||
    quantity > 100000
  ) {
    return null;
  }
  return Math.round(quantity * 100) / 100;
}

function revalidateStockViews() {
  updateTag("products");
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/products");
  revalidatePath("/");
  revalidatePath("/filled-donuts");
  revalidatePath("/mini-donuts");
}

export async function setDonutTodayStock(
  productId: string,
  quantity: number,
): Promise<{ error?: string; todayStock?: number }> {
  await requireAdmin();

  const stock = parseTodayStock(quantity);
  if (!productId || productId.length > 128 || stock === null) {
    return { error: "أدخل كمية بين 0 و100000 (الصفر مسموح)." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("donuts")
    .update({ today_stock: stock })
    .eq("id", productId)
    .select("today_stock")
    .maybeSingle();

  if (error || !data) {
    console.error("Unable to update today's stock.", error);
    return { error: "تعذر حفظ الكمية، يرجى المحاولة مرة أخرى." };
  }

  revalidateStockViews();
  return { todayStock: Number(data.today_stock) };
}

/** Set the same live quantity for every product in a single update. */
export async function setAllDonutsTodayStock(
  quantity: number,
): Promise<{ error?: string; updated?: number }> {
  await requireAdmin();

  const stock = parseTodayStock(quantity);
  if (stock === null) {
    return { error: "أدخل كمية بين 0 و100000 (الصفر مسموح)." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("donuts")
    .update({ today_stock: stock })
    .not("id", "is", null)
    .select("id");

  if (error) {
    console.error("Unable to update all products' today stock.", error);
    return { error: "تعذر تحديث مخزون المنتجات، يرجى المحاولة مرة أخرى." };
  }

  revalidateStockViews();
  return { updated: data?.length ?? 0 };
}

export async function deleteDonut(
  productId: string,
): Promise<ProductActionResult> {
  await requireAdmin();

  if (!productId || productId.length > 128) {
    return { error: invalidProductMessage };
  }

  const supabase = await createClient();

  try {
    const { data: deletedProduct, error } = await supabase
      .from("donuts")
      .delete()
      .eq("id", productId)
      .select("id")
      .maybeSingle();

    if (error) {
      console.error("Unable to delete donut.", error);
      return { error: "تعذر حذف المنتج، يرجى المحاولة مرة أخرى." };
    }
    if (!deletedProduct) {
      return { error: "المنتج المطلوب غير موجود أو غير متاح للحذف." };
    }
  } catch (error) {
    console.error("Unable to delete donut.", error);
    return { error: "تعذر حذف المنتج، يرجى المحاولة مرة أخرى." };
  }

  updateTag("products");
  revalidatePath("/dashboard/products");
  return {};
}
