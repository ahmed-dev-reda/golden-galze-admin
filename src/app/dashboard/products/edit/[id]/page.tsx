import { notFound } from "next/navigation";
import EditDonutForm from "@/components/forms/edit-donut-form";
import { getAdminProduct } from "@/lib/data/products";

export default async function EditDonutPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const donut = await getAdminProduct(id);
  if (!donut) notFound();

  return (
    <div className="p-6">
      <EditDonutForm donut={donut} mode="page" />
    </div>
  );
}
