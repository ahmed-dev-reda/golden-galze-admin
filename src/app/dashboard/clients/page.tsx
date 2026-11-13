import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth/admin";

export default function ClientsPage() {
  return (
    <Suspense
      fallback={<p className="text-sm text-muted-foreground">جارٍ التحميل...</p>}
    >
      <AdminClientsPage />
    </Suspense>
  );
}

async function AdminClientsPage() {
  await requireAdmin();
  return <div />;
}
