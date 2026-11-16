import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { requireAdmin } from "@/lib/auth/admin";
import ClientsTable from "@/components/tables/clients/client-table";
import ClientsTableSkeleton from "@/components/tables/clients/client-table-skeleton";

export default function BlockedClientsPage() {
  return (
    <Suspense
      fallback={
        <p className="text-sm text-muted-foreground">جارٍ التحميل...</p>
      }
    >
      <AdminBlockedClientsPage />
    </Suspense>
  );
}

async function AdminBlockedClientsPage() {
  await connection();
  await requireAdmin();

  return (
    <>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl">العملاء المحظورون</h1>
        <Link
          href="/dashboard/clients"
          className="text-sm text-primary underline-offset-4 hover:underline"
        >
          العودة إلى قائمة العملاء
        </Link>
      </div>
      <Suspense fallback={<ClientsTableSkeleton />}>
        <ClientsTable blockedOnly />
      </Suspense>
    </>
  );
}
