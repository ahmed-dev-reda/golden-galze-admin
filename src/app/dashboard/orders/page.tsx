import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth/admin";
import { connection } from "next/server";

export default function OrdersPage() {
  return (
    <Suspense
      fallback={
        <p className="text-sm text-muted-foreground">جارٍ التحميل...</p>
      }
    >
      <AdminOrdersPage />
    </Suspense>
  );
}

async function AdminOrdersPage() {
  await connection();
  await requireAdmin();
  return <div />;
}
