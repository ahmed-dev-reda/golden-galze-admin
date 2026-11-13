import { notFound } from "next/navigation";
import EditDonutForm from "@/components/forms/edit-modal-donut";
import { createClient } from "@/lib/supabase/server";

export default async function EditDonutPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const supabase = await createClient();

  const { data: donut, error } = await supabase
    .from("donuts")
    .select("*")
    .eq("id", id)
    .single();

  if (error || !donut) notFound();

  return (
    <div className="p-6">
      <EditDonutForm donut={donut} mode="page" />
    </div>
  );
}
