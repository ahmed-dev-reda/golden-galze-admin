import InfoCard from "@/components/general/info-card";

import { DollarSign, Eye, Users, VanIcon } from "lucide-react";

const stats = [
  {
    id: 1,
    title: "إجمالي المبيعات",
    icon: DollarSign,
    value: 1,
  },
  {
    id: 2,
    title: "الطلبات",
    icon: VanIcon,
    value: 1,
  },
  {
    id: 3,
    title: "الزيارات",
    icon: Eye,
    value: 1,
  },
  {
    id: 4,
    title: "العملاء",
    icon: Users,
    value: 1,
  },
];

export default function Dashboard() {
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
