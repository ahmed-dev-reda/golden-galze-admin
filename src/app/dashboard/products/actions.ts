"use server";

import { revalidatePath, updateTag } from "next/cache";
import { requireAdmin } from "@/lib/auth/admin";
import { createClient } from "@/lib/supabase/server";
import { uploadDonutImage } from "@/lib/supabase/upload-image";

type ProductActionResult = { error?: string };

const invalidProductMessage = "يرجى التحقق من بيانات المنتج.";
const saveProductErrorMessage = "تعذر حفظ المنتج، يرجى المحاولة مرة أخرى.";

function getString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : null;
}

function getProductValues(formData: FormData) {
  const name = getString(formData, "name")?.trim();
  const description = getString(formData, "description")?.trim() ?? "";
  const priceValue = getString(formData, "price");
  const quantityValue = getString(formData, "quantity");
  const availabilityValue = getString(formData, "is_available");
  const price = Number(priceValue);
  const quantity = Number(quantityValue);

  if (
    !name ||
    name.length > 100 ||
    description.length > 2000 ||
    !priceValue ||
    !Number.isSafeInteger(price) ||
    price <= 0 ||
    quantityValue === null ||
    !Number.isSafeInteger(quantity) ||
    quantity < 0 ||
    (availabilityValue !== "true" && availabilityValue !== "false")
  ) {
    return null;
  }

  return {
    name,
    description: description || null,
    price,
    quantity,
    is_available: availabilityValue === "true",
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
): Promise<ProductActionResult> {
  await requireAdmin();

  const product = getProductValues(formData);
  const image = getImage(formData);
  if (!product || !isValidImage(image)) {
    return { error: invalidProductMessage };
  }

  const supabase = await createClient();
  let imageUrl: string | null = null;

  try {
    if (image) imageUrl = await uploadDonutImage(image, supabase);

    const { error } = await supabase.from("donuts").insert({
      ...product,
      image_url: imageUrl,
    });

    if (error) {
      console.error("Unable to create donut.", error);
      return { error: saveProductErrorMessage };
    }
  } catch (error) {
    console.error("Unable to create donut.", error);
    return { error: saveProductErrorMessage };
  }

  updateTag("products");
  revalidatePath("/dashboard/products");
  return {};
}

export async function updateDonut(
  formData: FormData,
): Promise<ProductActionResult> {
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

    let imageUrl = removeImageValue === "true" ? null : existingProduct.image_url;
    if (image) imageUrl = await uploadDonutImage(image, supabase);

    const { data: updatedProduct, error } = await supabase
      .from("donuts")
      .update({
        ...product,
        image_url: imageUrl,
      })
      .eq("id", id)
      .select("id")
      .maybeSingle();

    if (error) {
      console.error("Unable to update donut.", error);
      return { error: saveProductErrorMessage };
    }
    if (!updatedProduct) {
      return { error: "المنتج المطلوب غير موجود أو غير متاح للتعديل." };
    }
  } catch (error) {
    console.error("Unable to update donut.", error);
    return { error: saveProductErrorMessage };
  }

  updateTag("products");
  revalidatePath("/dashboard/products");
  return {};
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
