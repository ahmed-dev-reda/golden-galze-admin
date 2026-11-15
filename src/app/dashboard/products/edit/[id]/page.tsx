import { notFound } from "next/navigation";
import { connection } from "next/server";

import EditDonutForm from "@/components/forms/edit-donut-form";
import { getAdminProduct } from "@/lib/data/products";

export default async function EditDonutPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  const donut = await getAdminProduct(id);
  if (!donut) notFound();

  return (
    <div className="p-6">
      <EditDonutForm donut={donut} mode="page" />
    </div>
  );
}
