import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth/admin";
import { connection } from "next/server";
import ClientsTable from "@/components/tables/clients/client-table";
import ClientsTableSkeleton from "@/components/tables/clients/client-table-skeleton";
import BlockCustomerByPhoneForm from "@/components/tables/clients/block-customer-by-phone-form";
import Link from "next/link";

export default function ClientsPage() {
  return (
    <Suspense
      fallback={
        <p className="text-sm text-muted-foreground">جارٍ التحميل...</p>
      }
    >
      <AdminClientsPage />
    </Suspense>
  );
}

async function AdminClientsPage() {
  await connection();
  await requireAdmin();
  return (
    <>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl">الزباين</h1>
        <Link
          href="/dashboard/clients/blocked"
          className="text-sm text-primary underline-offset-4 hover:underline"
        >
          عرض قائمة العملاء المحظورين
        </Link>
      </div>
      <div className="mb-6 rounded-xl border p-4">
        <BlockCustomerByPhoneForm />
      </div>
      <Suspense fallback={<ClientsTableSkeleton />}>
        <ClientsTable />
      </Suspense>
    </>
  );
}
