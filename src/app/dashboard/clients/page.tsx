import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth/admin";
import { connection } from "next/server";
import { Loader } from "lucide-react";
import ClientsTable from "@/components/tables/clients/client-table";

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
      <h1 className="mb-4 text-2xl">الزباين</h1>
      <Suspense
        fallback={
          <div className="mt-20">
            <p className="text-center">جاري تحميل الزباين...</p>
            <Loader className="mx-auto mt-4 h-8 w-8 animate-spin text-primary" />
          </div>
        }
      >
        <ClientsTable />
      </Suspense>
    </>
  );
}
