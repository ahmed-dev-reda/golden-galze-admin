import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth/admin";
import { connection } from "next/server";
import ClientsTable from "@/components/tables/clients/client-table";
import ClientsTableSkeleton from "@/components/tables/clients/client-table-skeleton";
import BlockCustomerByPhoneForm from "@/components/tables/clients/block-customer-by-phone-form";
import { TableSearch } from "@/components/dashboard/table-search";
import Link from "next/link";

export default function ClientsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <p className="text-sm text-muted-foreground">جارٍ التحميل...</p>
      }
    >
      <AdminClientsPage searchParams={searchParams} />
    </Suspense>
  );
}

async function AdminClientsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  await connection();
  await requireAdmin();
  const params = await searchParams;
  const query = typeof params.q === "string" ? params.q : "";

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
      <div className="mb-4">
        <Suspense
          fallback={
            <div className="h-9 w-full animate-pulse rounded-md bg-muted sm:max-w-md" />
          }
        >
          <TableSearch
            placeholder="ابحث بالاسم أو رقم التليفون"
            className="w-full sm:max-w-md"
          />
        </Suspense>
      </div>
      <div className="mb-6 rounded-xl border p-4">
        <BlockCustomerByPhoneForm />
      </div>
      <Suspense fallback={<ClientsTableSkeleton />}>
        <ClientsTable query={query} />
      </Suspense>
    </>
  );
}
