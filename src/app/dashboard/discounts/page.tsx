import { Suspense } from "react";
import { connection } from "next/server";

import DiscountCodeForm from "@/components/forms/discount-code-form";
import DiscountCodesTable from "@/components/tables/discounts/discount-codes-table";
import { Skeleton } from "@/components/ui/skeleton";
import { getAdminDiscountCodes } from "@/lib/data/discount-codes";

export default function DiscountsPage() {
  return (
    <Suspense fallback={<DiscountsSkeleton />}>
      <AdminDiscountsPage />
    </Suspense>
  );
}

async function AdminDiscountsPage() {
  await connection();
  const { codes, missingTable } = await getAdminDiscountCodes();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl">أكواد الخصم</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          أضف كود خصم واختار هو يعمل إيه: خصم مبلغ ثابت، نسبة مئوية، أو توصيل
          مجاني.
        </p>
      </div>

      <DiscountCodeForm />

      {!missingTable && <DiscountCodesTable codes={codes} />}
    </div>
  );
}

function DiscountsSkeleton() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-4 w-80" />
      </div>
      <Skeleton className="h-80 rounded-xl" />
      <Skeleton className="h-56 rounded-xl" />
    </div>
  );
}
