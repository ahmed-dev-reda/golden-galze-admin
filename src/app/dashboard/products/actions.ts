"use server";

import { revalidatePath, updateTag } from "next/cache";

import { requireAdmin } from "@/lib/auth/admin";
import { createClient } from "@/lib/supabase/server";
import { uploadDonutImage } from "@/lib/supabase/upload-image";
import type { Donut } from "@/components/tables/products/products-table";
import {
  productCategorySchema,
  productFormDataSchema,
  productIdSchema,
  productImageSchema,
  updateProductFormDataSchema,
} from "@/lib/validations/product";
import { stockQuantitySchema } from "@/lib/validations/stock";
import { firstZodError } from "@/lib/validations/utils";

type ProductActionResult = { error?: string };
type CreateProductActionResult =
  | { error: string }
  | { product: Donut; warning?: string };
type UpdateProductActionResult =
  | { error: string }
  | { product: Donut; warning?: string };

const invalidProductMessage = "يرجى التحقق من بيانات المنتج.";
const saveProductErrorMessage = "تعذر حفظ المنتج، يرجى المحاولة مرة أخرى.";
const missingDiscountPriceMessage =
  "سعر الخصم محتاج تحديث قاعدة البيانات أول مرة. شغّل كود SQL المرفق (إضافة عمود discount_price) ثم حاول الحفظ تاني.";
const missingDescriptionMessage =
  "اتحفظ المنتج بدون الوصف لأن عمود description لسه مش موجود في قاعدة البيانات. شغّل ملف SQL المرفق (إضافة عمود description) ثم احفظ الوصف تاني.";

function getString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function isMissingDiscountPriceColumn(error: {
  message?: string;
  details?: string;
  hint?: string;
}) {
  const text = [error.message, error.details, error.hint]
    .filter(Boolean)
    .join(" ");
  return /discount_price/i.test(text);
}

function isMissingDescriptionColumn(error: {
  message?: string;
  details?: string;
  hint?: string;
}) {
  const text = [error.message, error.details, error.hint]
    .filter(Boolean)
    .join(" ");
  return /description/i.test(text) && /column|does not exist|schema cache/i.test(text);
}

type ProductInput = NonNullable<ReturnType<typeof readProductInput>>;

type ProductRowOptions = {
  includeDiscountPrice?: boolean;
  includeDescription?: boolean;
};

/**
 * Builds the database row for a product. Optional columns are omitted only when
 * retrying after a missing-column error, so the other fields can still save
 * until the matching migration runs.
 */
function productRow(
  product: ProductInput,
  imageUrl: string | null,
  {
    includeDiscountPrice = true,
    includeDescription = true,
  }: ProductRowOptions = {},
) {
  return {
    name: product.name,
    ...(includeDescription
      ? { description: product.description.trim() || null }
      : {}),
    price: product.price,
    ...(includeDiscountPrice
      ? { discount_price: product.discount_price }
      : {}),
    category: product.category,
    is_available: product.is_available,
    today_stock: product.today_stock,
    image_url: imageUrl,
  };
}

/**
 * `quantity` was a legacy column and does not exist in the live donuts table.
 * Today's quantity lives in `today_stock`; an empty field means "not set".
 */
function readProductInput(formData: FormData) {
  const parsed = productFormDataSchema.safeParse({
    name: getString(formData, "name").trim(),
    description: getString(formData, "description").trim(),
    price: getString(formData, "price").trim(),
    discount_price: getString(formData, "discount_price").trim(),
    today_stock: getString(formData, "today_stock").trim(),
    category: getString(formData, "category"),
    is_available: getString(formData, "is_available"),
  });

  if (!parsed.success) return null;

  return {
    name: parsed.data.name,
    description: parsed.data.description,
    price: Number(parsed.data.price),
    discount_price:
      parsed.data.discount_price === ""
        ? null
        : Number(parsed.data.discount_price),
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

export async function createProduct(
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
  let warning: string | undefined;
  const rowOptions: ProductRowOptions = {};

  try {
    if (image) imageUrl = await uploadDonutImage(image, supabase);

    let result = await supabase
      .from("donuts")
      .insert(productRow(product, imageUrl, rowOptions))
      .select("*")
      .single();

    // Until the description migration runs, save the rest of the product and
    // warn the admin instead of failing the whole form.
    if (result.error && isMissingDescriptionColumn(result.error)) {
      console.error("Description column is missing.", result.error);
      rowOptions.includeDescription = false;
      warning = missingDescriptionMessage;
      result = await supabase
        .from("donuts")
        .insert(productRow(product, imageUrl, rowOptions))
        .select("*")
        .single();
    }

    // Until the discount_price migration runs, keep saving the rest of the
    // product instead of failing the whole form.
    if (result.error && isMissingDiscountPriceColumn(result.error)) {
      if (product.discount_price !== null) {
        console.error("Discount price column is missing.", result.error);
        return { error: missingDiscountPriceMessage };
      }
      rowOptions.includeDiscountPrice = false;
      result = await supabase
        .from("donuts")
        .insert(productRow(product, imageUrl, rowOptions))
        .select("*")
        .single();
    }

    if (result.error) {
      console.error("Unable to create product.", result.error);
      return { error: saveProductErrorMessage };
    }
    if (!result.data) {
      console.error("Unable to create product: no product was returned.");
      return { error: saveProductErrorMessage };
    }
    createdProduct = result.data;
  } catch (error) {
    console.error("Unable to create product.", error);
    return { error: saveProductErrorMessage };
  }

  updateTag("products");
  revalidatePath("/dashboard/products");
  return warning ? { product: createdProduct, warning } : { product: createdProduct };
}

export async function updateProduct(
  formData: FormData,
): Promise<UpdateProductActionResult> {
  await requireAdmin();

  const parsed = updateProductFormDataSchema.safeParse({
    id: getString(formData, "id"),
    name: getString(formData, "name").trim(),
    description: getString(formData, "description").trim(),
    price: getString(formData, "price").trim(),
    discount_price: getString(formData, "discount_price").trim(),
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
    description: parsed.data.description,
    price: Number(parsed.data.price),
    discount_price:
      parsed.data.discount_price === ""
        ? null
        : Number(parsed.data.discount_price),
    category: parsed.data.category,
    is_available: parsed.data.is_available === "true",
    today_stock:
      parsed.data.today_stock === ""
        ? null
        : Math.round(Number(parsed.data.today_stock) * 100) / 100,
  };

  const supabase = await createClient();
  let updatedProduct: Donut;
  let warning: string | undefined;
  const rowOptions: ProductRowOptions = {};

  try {
    const { data: existingProduct, error: lookupError } = await supabase
      .from("donuts")
      .select("image_url")
      .eq("id", parsed.data.id)
      .maybeSingle();

    if (lookupError) {
      console.error("Unable to find product for update.", lookupError);
      return { error: saveProductErrorMessage };
    }

    if (!existingProduct) {
      return { error: "المنتج المطلوب غير موجود." };
    }

    let imageUrl =
      parsed.data.remove_image === "true" ? null : existingProduct.image_url;
    if (image) imageUrl = await uploadDonutImage(image, supabase);

    let result = await supabase
      .from("donuts")
      .update(productRow(product, imageUrl, rowOptions))
      .eq("id", parsed.data.id)
      .select("*")
      .maybeSingle();

    // Until the description migration runs, save the rest of the product and
    // warn the admin instead of failing the whole form.
    if (result.error && isMissingDescriptionColumn(result.error)) {
      console.error("Description column is missing.", result.error);
      rowOptions.includeDescription = false;
      warning = missingDescriptionMessage;
      result = await supabase
        .from("donuts")
        .update(productRow(product, imageUrl, rowOptions))
        .eq("id", parsed.data.id)
        .select("*")
        .maybeSingle();
    }

    // A product without a discount can still be saved before the migration;
    // only accepting a discount requires the new column.
    if (result.error && isMissingDiscountPriceColumn(result.error)) {
      if (product.discount_price !== null) {
        console.error("Discount price column is missing.", result.error);
        return { error: missingDiscountPriceMessage };
      }
      rowOptions.includeDiscountPrice = false;
      result = await supabase
        .from("donuts")
        .update(productRow(product, imageUrl, rowOptions))
        .eq("id", parsed.data.id)
        .select("*")
        .maybeSingle();
    }

    if (result.error) {
      console.error("Unable to update product.", result.error);
      return { error: saveProductErrorMessage };
    }
    if (!result.data) {
      return { error: "المنتج المطلوب غير موجود أو غير متاح للتعديل." };
    }
    updatedProduct = result.data;
  } catch (error) {
    console.error("Unable to update product.", error);
    return { error: saveProductErrorMessage };
  }

  updateTag("products");
  revalidatePath("/dashboard/products");
  return warning ? { product: updatedProduct, warning } : { product: updatedProduct };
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

export type DeleteProductCategoryResult = {
  error?: string;
  success?: true;
  /** How many products lost the category. */
  deleted?: number;
};

/**
 * Categories live as free text on `donuts.category`, so deleting one means
 * clearing it from every product that uses it. The products stay in place; the
 * category disappears from the dashboard options once no product uses it.
 */
export async function deleteProductCategory(
  category: string,
): Promise<DeleteProductCategoryResult> {
  await requireAdmin();

  const parsed = productCategorySchema.safeParse(category);
  if (!parsed.success) {
    return { error: firstZodError(parsed.error) };
  }

  const supabase = await createClient();

  try {
    const { data, error } = await supabase
      .from("donuts")
      .update({ category: "" })
      .eq("category", parsed.data)
      .select("id");

    if (error) {
      console.error("Unable to delete a product category.", error);
      return { error: "تعذر حذف الصنف، يرجى المحاولة مرة أخرى." };
    }
    if (!data || data.length === 0) {
      return { error: "الصنف غير موجود أو تم حذفه بالفعل." };
    }

    updateTag("products");
    revalidatePath("/dashboard");
    revalidatePath("/dashboard/products");
    return { success: true, deleted: data.length };
  } catch (error) {
    console.error("Unable to delete a product category.", error);
    return { error: "تعذر حذف الصنف، يرجى المحاولة مرة أخرى." };
  }
}
