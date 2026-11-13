import { notFound } from "next/navigation";
import EditDonutForm from "@/components/forms/edit-donut-form";
import { getAdminProduct } from "@/lib/data/products";

export default async function EditDonutModalPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const donut = await getAdminProduct(id);
  if (!donut) notFound();

  return <EditDonutForm donut={donut} mode="modal" />;
}
