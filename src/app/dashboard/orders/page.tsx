import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth/admin";

export default function OrdersPage() {
  return (
    <Suspense
      fallback={<p className="text-sm text-muted-foreground">جارٍ التحميل...</p>}
    >
      <AdminOrdersPage />
    </Suspense>
  );
}

async function AdminOrdersPage() {
  await requireAdmin();
  return <div />;
}
