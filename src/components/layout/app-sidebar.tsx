"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import LogoutButton from "@/components/logout-button";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarMenu,
  SidebarMenuItem,
} from "@/components/ui/sidebar";

import { routes } from "@/data/sidebar";
import { cn } from "@/lib/utils";

export function AppSidebar() {
  const pathname = usePathname();

  return (
    <Sidebar side="right">
      <SidebarContent>
        <SidebarMenu className="gap-2">
          {routes.map((route) => {
            const Icon = route.icon;

            const active = pathname === route.href;

            return (
              <SidebarMenuItem key={route.href}>
                <Link
                  href={route.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2.5",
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
      </SidebarContent>
      <SidebarFooter className="flex flex-col gap-2 p-3">
        <LogoutButton />
      </SidebarFooter>
    </Sidebar>
  );
}
