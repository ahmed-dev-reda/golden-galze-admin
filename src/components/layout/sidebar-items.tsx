"use client";
import { usePathname } from "next/navigation";
import { SidebarMenu, SidebarMenuItem, useSidebar } from "../ui/sidebar";

import { cn } from "@/lib/utils";
import { routes } from "@/data/sidebar";
import Link from "next/link";

export default function SidebarItems() {
  const pathname = usePathname();
  const { setOpenMobile, isMobile } = useSidebar();
  return (
    <SidebarMenu className="gap-2">
      {routes.map((route) => {
        const Icon = route.icon;
        const active =
          route.href === "/dashboard"
            ? pathname === "/dashboard"
            : pathname === route.href || pathname.startsWith(`${route.href}/`);
        return (
          <SidebarMenuItem key={route.href}>
            <Link
              href={route.href}
              aria-current={active ? "page" : undefined}
              onClick={() => {
                if (isMobile) setOpenMobile(false);
              }}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 mx-4",
                "text-sm font-medium transition-colors duration-200",
                "hover:bg-accent hover:text-accent-foreground",
                active
                  ? "bg-primary text-primary-foreground shadow-sm hover:bg-primary hover:text-primary-foreground"
                  : "text-muted-foreground",
              )}
            >
              <Icon size={20} className="shrink-0" />
              <span>{route.name}</span>
            </Link>
          </SidebarMenuItem>
        );
      })}
    </SidebarMenu>
  );
}
