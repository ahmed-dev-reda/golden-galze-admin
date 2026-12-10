"use server";

import { revalidatePath, updateTag } from "next/cache";

import { requireAdmin } from "@/lib/auth/admin";
import { createClient } from "@/lib/supabase/server";
import { uploadDonutImage } from "@/lib/supabase/upload-image";
import type { Donut } from "@/components/tables/products/products-table";
import {
  productFormDataSchema,
  productIdSchema,
  productImageSchema,
  updateProductFormDataSchema,
} from "@/lib/validations/product";
import { stockQuantitySchema } from "@/lib/validations/stock";
import { firstZodError } from "@/lib/validations/utils";

type ProductActionResult = { error?: string };
type CreateProductActionResult = { error: string } | { product: Donut };
type UpdateProductActionResult = { error: string } | { product: Donut };

const invalidProductMessage = "يرجى التحقق من بيانات المنتج.";
const saveProductErrorMessage = "تعذر حفظ المنتج، يرجى المحاولة مرة أخرى.";

function getString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

/**
 * `quantity` was a legacy column and does not exist in the live donuts table.
 * Today's quantity lives in `today_stock`; an empty field means "not set".
 */
function readProductInput(formData: FormData) {
  const parsed = productFormDataSchema.safeParse({
    name: getString(formData, "name").trim(),
    price: getString(formData, "price").trim(),
    today_stock: getString(formData, "today_stock").trim(),
    category: getString(formData, "category"),
    is_available: getString(formData, "is_available"),
  });

  if (!parsed.success) return null;

  return {
    name: parsed.data.name,
    price: Number(parsed.data.price),
    category: parsed.data.category,
    is_available: parsed.data.is_available === "true",
    today_stock:
      parsed.data.today_stock === ""
        ? null
        : Math.round(Number(parsed.data.today_stock) * 100) / 100,
  };
}

function readImage(formData: FormData): { image: File | null } | null {
  const value = formData.get("image");
  const candidate =
    value === null || (value instanceof File && value.size === 0) ? null : value;
  const parsed = productImageSchema.safeParse(candidate);
  return parsed.success ? { image: parsed.data } : null;
}

export async function createDonut(
  formData: FormData,
): Promise<CreateProductActionResult> {
  await requireAdmin();

  const product = readProductInput(formData);
  const imageResult = readImage(formData);
  if (!product || !imageResult) {
    return { error: invalidProductMessage };
  }
  const image = imageResult.image;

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

  const parsed = updateProductFormDataSchema.safeParse({
    id: getString(formData, "id"),
    name: getString(formData, "name").trim(),
    price: getString(formData, "price").trim(),
    today_stock: getString(formData, "today_stock").trim(),
    category: getString(formData, "category"),
    is_available: getString(formData, "is_available"),
    remove_image: getString(formData, "remove_image"),
  });
  const imageResult = readImage(formData);
  if (!parsed.success || !imageResult) {
    return { error: invalidProductMessage };
  }
  const image = imageResult.image;

  const product = {
    name: parsed.data.name,
    price: Number(parsed.data.price),
    category: parsed.data.category,
    is_available: parsed.data.is_available === "true",
    today_stock:
      parsed.data.today_stock === ""
        ? null
        : Math.round(Number(parsed.data.today_stock) * 100) / 100,
  };

  const supabase = await createClient();
  let updatedProduct: Donut;

  try {
    const { data: existingProduct, error: lookupError } = await supabase
      .from("donuts")
      .select("image_url")
      .eq("id", parsed.data.id)
      .maybeSingle();

    if (lookupError) {
      console.error("Unable to find donut for update.", lookupError);
      return { error: saveProductErrorMessage };
    }

    if (!existingProduct) {
      return { error: "المنتج المطلوب غير موجود." };
    }

    let imageUrl =
      parsed.data.remove_image === "true" ? null : existingProduct.image_url;
    if (image) imageUrl = await uploadDonutImage(image, supabase);

    const { data, error } = await supabase
      .from("donuts")
      .update({
        ...product,
        image_url: imageUrl,
      })
      .eq("id", parsed.data.id)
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

function revalidateStockViews() {
  updateTag("products");
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/products");
  revalidatePath("/");
  revalidatePath("/filled-donuts");
  revalidatePath("/mini-donuts");
}

/**
 * today_stock is a numeric column, so fractional values are valid and zero is
 * allowed. There is no stock_date column in the live database; the effective
 * date is the server's Cairo business date and is deliberately not written.
 */
export async function setDonutTodayStock(
  productId: string,
  quantity: number,
): Promise<{ error?: string; todayStock?: number }> {
  await requireAdmin();

  const id = productIdSchema.safeParse(productId);
  if (!id.success) {
    return { error: firstZodError(id.error) };
  }

  const stock = stockQuantitySchema.safeParse(quantity);
  if (!stock.success) {
    return { error: firstZodError(stock.error) };
  }
  const rounded = Math.round(stock.data * 100) / 100;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("donuts")
    .update({ today_stock: rounded })
    .eq("id", id.data)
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

  const stock = stockQuantitySchema.safeParse(quantity);
  if (!stock.success) {
    return { error: firstZodError(stock.error) };
  }
  const rounded = Math.round(stock.data * 100) / 100;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("donuts")
    .update({ today_stock: rounded })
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

  const id = productIdSchema.safeParse(productId);
  if (!id.success) {
    return { error: invalidProductMessage };
  }

  const supabase = await createClient();

  try {
    const { data: deletedProduct, error } = await supabase
      .from("donuts")
      .delete()
      .eq("id", id.data)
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
