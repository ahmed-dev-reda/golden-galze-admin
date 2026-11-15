import InfoCard from "@/components/general/info-card";
import { requireAdmin } from "@/lib/auth/admin";
import { Suspense } from "react";

import { DollarSign, Users, VanIcon } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { connection } from "next/server";

export default function Dashboard() {
  return (
    <Suspense
      fallback={
        <p className="text-sm text-muted-foreground">جارٍ التحميل...</p>
      }
    >
      <AdminDashboard />
    </Suspense>
  );
}

async function AdminDashboard() {
  await connection();
  await requireAdmin();

  const supabase = await createClient();
  const [orderItems, orders, customers] = await Promise.all([
    supabase.from("order_items").select("unit_price, quantity"),
    supabase.from("orders").select("id", { count: "exact", head: true }),
    supabase.from("customers").select("id", { count: "exact", head: true }),
  ]);

  if (orderItems.error) throw orderItems.error;
  if (orders.error) throw orders.error;
  if (customers.error) throw customers.error;

  const totalSales = orderItems.data.reduce(
    (total, item) => total + Number(item.unit_price) * Number(item.quantity),
    0,
  );
  const stats = [
    {
      id: 1,
      title: "إجمالي المبيعات",
      icon: DollarSign,
      value: totalSales,
    },
    {
      id: 2,
      title: "الطلبات",
      icon: VanIcon,
      value: orders.count ?? 0,
    },

    {
      id: 4,
      title: "العملاء",
      icon: Users,
      value: customers.count ?? 0,
    },
  ];
  return (
    <>
      <h1 className="mb-4 text-2xl">لوحة التحكم</h1>

      <div className="flex flex-wrap gap-8 py-6">
        {stats.map((stat) => (
          <InfoCard
            key={stat.id}
            title={stat.title}
            icon={stat.icon}
            value={stat.value}
          />
        ))}
      </div>
    </>
  );
}
