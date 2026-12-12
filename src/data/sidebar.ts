import {
  BadgePercent,
  Box,

  LayoutDashboard,
  Settings,
  Users,
  Van,
} from "lucide-react";
import { LucideIcon } from "lucide-react/types";

export type SideBarRoute = {
  href: string;
  name: string;
  icon: LucideIcon;
};
export const routes: SideBarRoute[] = [
  { href: "/dashboard", name: "لوحة التحكم", icon: LayoutDashboard },
  { href: "/dashboard/products", name: "المنتجات", icon: Box },
  { href: "/dashboard/discounts", name: "أكواد الخصم", icon: BadgePercent },
  { href: "/dashboard/orders", name: "الطلبات", icon: Van },
  { href: "/dashboard/clients", name: "الزباين", icon: Users },
  { href: "/dashboard/settings", name: "إعدادات المتجر", icon: Settings },
];
