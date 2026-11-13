import { notFound } from "next/navigation";
import EditDonutForm from "@/components/forms/edit-modal-donut";
import { createClient } from "@/lib/supabase/server";

export default async function EditDonutModalPage({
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

  return <EditDonutForm donut={donut} mode="modal" />;
}
