import { notFound } from "next/navigation";
import EditDonutForm from "@/components/forms/edit-donut-form";
import { getAdminProduct } from "@/lib/data/products";
import { Suspense } from "react";
import { connection } from "next/server";
import { type Donut } from "@/components/tables/products/products-table";
import ProductLoadingOverlay from "@/components/product-loading-overlay";

export default async function EditDonutPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const donut = await getAdminProduct(id);
  if (!donut) notFound();

  return (
    <Suspense fallback={<ProductLoadingOverlay />}>
      <EditDonutComponent donut={donut} />
    </Suspense>
  );
}

async function EditDonutComponent({ donut }: { donut: Donut }) {
  await connection();

  return (
    <div className="p-6">
      <EditDonutForm donut={donut} mode="page" />
    </div>
  );
}
