import { BoxIcon, LayoutDashboard, Users, Van } from "lucide-react";
import { LucideIcon } from "lucide-react/types";

export type SideBarRoute = {
  href: string;
  name: string;
  icon: LucideIcon;
};
export const routes: SideBarRoute[] = [
  { href: "/dashboard", name: "لوحة التحكم", icon: LayoutDashboard },
  { href: "/dashboard/products", name: "المنتجات", icon: BoxIcon },
  { href: "/dashboard/orders", name: "الطلبات", icon: Van },
  { href: "/dashboard/clients", name: "العملاء", icon: Users },
];
