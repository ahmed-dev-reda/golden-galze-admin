import ProductsTable from "@/components/tables/products/products-table";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth/admin";
import { connection } from "next/server";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";

export default function Products() {
  return <AdminProductsPage />;
}

async function AdminProductsPage() {
  await connection();
  await requireAdmin();

  return (
    <>
      <h1 className="mb-4 text-2xl">المنتجات</h1>

      <Suspense fallback={<ProductsTableSkeleton />}>
        <ProductsTable />
      </Suspense>
    </>
  );
}

function ProductsTableSkeleton() {
  return (
    <div className="overflow-x-auto rounded-xl border">
      <Table className="min-w-md">
        <TableHeader>
          <TableRow>
            <TableHead className="text-right" colSpan={3}>
              المنتج
            </TableHead>
            <TableHead className="text-right">السعر</TableHead>
            <TableHead className="text-right">الحالة</TableHead>
            <TableHead className="text-right">تاريخ الإضافة</TableHead>
            <TableHead className="text-left">الإجراءات</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {Array.from({ length: 5 }, (_, index) => (
            <TableRow key={index}>
              <TableCell colSpan={3}>
                <div className="flex items-center gap-3">
                  <Skeleton className="size-12 rounded-lg" />
                  <Skeleton className="h-4 w-28" />
                </div>
              </TableCell>
              <TableCell>
                <Skeleton className="h-4 w-16" />
              </TableCell>
              <TableCell>
                <Skeleton className="h-5 w-20 rounded-full" />
              </TableCell>
              <TableCell>
                <Skeleton className="h-4 w-20" />
              </TableCell>
              <TableCell className="text-left">
                <Skeleton className="ml-auto size-8" />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
