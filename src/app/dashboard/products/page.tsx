import ProductsTable from "@/components/tables/products/products-table";
import { Loader } from "lucide-react";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth/admin";
import { connection } from "next/server";

export default function Products() {
  return (
    <Suspense
      fallback={
        <p className="text-sm text-muted-foreground">جارٍ التحميل...</p>
      }
    >
      <AdminProductsPage />
    </Suspense>
  );
}

async function AdminProductsPage() {
  await connection();
  await requireAdmin();

  return (
    <>
      <h1 className="mb-4 text-2xl">المنتجات</h1>
      <Suspense
        fallback={
          <div className="mt-20">
            <p className="text-center">جاري تحميل المنتجات...</p>
            <Loader className="mx-auto mt-4 h-8 w-8 animate-spin text-primary" />
          </div>
        }
      >
        <ProductsTable />
      </Suspense>
    </>
  );
}
